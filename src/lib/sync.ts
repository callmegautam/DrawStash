import type { CanvasData } from "./excalidraw";
import {
  createGist,
  findGist,
  getGist,
  GistError,
  readGistFile,
  updateGist,
  type Gist,
  type GistChanges,
} from "./gist";
import { recordVersion, takeHistory } from "./history";
import {
  dataKey,
  getSnapshotData,
  isCanvasData,
  isMeta,
  readDeleted,
  readIndex,
  StorageError,
  thumbKey,
  writeDeleted,
  writeIndex,
  type SnapshotMeta,
} from "./storage";
import { planSync, revisionOf, type SyncState } from "./sync-plan";

const KEY_SYNC = "sync";
const MANIFEST = "excalisave.json";
const MANIFEST_FORMAT = "excalisave-sync";
const MANIFEST_VERSION = 1;
const GIST_DESCRIPTION = "ExcaliSave sync";
// GitHub serves gist files in full only up to this size.
const MAX_FILE_BYTES = 10 * 1024 * 1024;
const BATCH_BYTES = 8 * 1024 * 1024;

const fileName = (id: string) => `snap-${id}.json`;

export interface SyncSettings {
  token: string;
  gistId?: string;
  gistUrl?: string;
  syncedAt?: number;
}

export interface SyncResult {
  uploaded: number;
  downloaded: number;
  removed: number;
  tooLarge: string[];
}

export async function getSyncSettings(): Promise<SyncSettings | null> {
  const res = await chrome.storage.local.get(KEY_SYNC);
  return (res[KEY_SYNC] as SyncSettings | undefined) ?? null;
}

export async function setSyncSettings(settings: SyncSettings | null): Promise<void> {
  if (settings) await chrome.storage.local.set({ [KEY_SYNC]: settings });
  else await chrome.storage.local.remove(KEY_SYNC);
}

async function openGist(settings: SyncSettings): Promise<Gist> {
  const { token } = settings;
  if (settings.gistId) {
    try {
      return await getGist(token, settings.gistId);
    } catch (err) {
      if (!(err instanceof GistError) || err.status !== 404) throw err;
    }
  }
  const found = await findGist(token, MANIFEST);
  if (found) return getGist(token, found);
  return createGist(token, GIST_DESCRIPTION, {
    [MANIFEST]: { content: manifestText({ snapshots: [], deleted: {} }) },
  });
}

function manifestText(state: SyncState): string {
  return JSON.stringify({ format: MANIFEST_FORMAT, version: MANIFEST_VERSION, ...state });
}

async function readManifest(gist: Gist): Promise<SyncState> {
  const file = gist.files[MANIFEST];
  if (!file) return { snapshots: [], deleted: {} };
  const parsed = JSON.parse(await readGistFile(file)) as Partial<SyncState> & {
    format?: string;
    version?: number;
  };
  if (parsed.format !== MANIFEST_FORMAT || !Array.isArray(parsed.snapshots)) {
    throw new StorageError("The sync gist does not hold ExcaliSave data.");
  }
  if ((parsed.version ?? 0) > MANIFEST_VERSION) {
    throw new StorageError("The sync gist was written by a newer ExcaliSave. Update first.");
  }
  return { snapshots: parsed.snapshots.filter(isMeta), deleted: parsed.deleted ?? {} };
}

async function readRemoteData(gist: Gist, id: string): Promise<CanvasData | null> {
  const file = gist.files[fileName(id)];
  if (!file) return null;
  const data = JSON.parse(await readGistFile(file)) as unknown;
  return isCanvasData(data) ? data : null;
}

function batches(changes: GistChanges): GistChanges[] {
  const result: GistChanges[] = [];
  let batch: GistChanges = {};
  let size = 0;
  for (const [name, change] of Object.entries(changes)) {
    const bytes = change?.content.length ?? 0;
    if (size > 0 && size + bytes > BATCH_BYTES) {
      result.push(batch);
      batch = {};
      size = 0;
    }
    batch[name] = change;
    size += bytes;
  }
  if (Object.keys(batch).length > 0) result.push(batch);
  return result;
}

export async function syncNow(): Promise<SyncResult> {
  const settings = await getSyncSettings();
  if (!settings) throw new StorageError("Connect a GitHub token first.");

  const gist = await openGist(settings);
  // GitHub lists at most 300 files; merging a partial list would lose saves.
  if (gist.truncated) throw new StorageError("The sync gist has too many files to read.");
  const remote = await readManifest(gist);
  const local: SyncState = { snapshots: await readIndex(), deleted: await readDeleted() };
  const plan = planSync(local, remote);
  const result: SyncResult = { uploaded: 0, downloaded: 0, removed: 0, tooLarge: [] };

  const nextRemote = new Map(remote.snapshots.map((s) => [s.id, s]));
  const changes: GistChanges = {};
  for (const id of plan.upload) {
    const meta = local.snapshots.find((s) => s.id === id);
    const data = await getSnapshotData(id);
    if (!meta || !data) continue;
    const content = JSON.stringify(data);
    if (new Blob([content]).size > MAX_FILE_BYTES) {
      result.tooLarge.push(meta.label);
      continue;
    }
    changes[fileName(id)] = { content };
    nextRemote.set(id, meta);
    result.uploaded++;
  }
  for (const id of plan.removeRemote) {
    nextRemote.delete(id);
    if (gist.files[fileName(id)]) changes[fileName(id)] = null;
  }

  const downloads: { meta: SnapshotMeta; data: CanvasData }[] = [];
  for (const meta of plan.download) {
    const data = await readRemoteData(gist, meta.id);
    if (data) downloads.push({ meta, data });
  }

  for (const batch of batches(changes)) await updateGist(settings.token, gist.id, batch);
  // Written last so it never points at a file that failed to upload.
  await updateGist(settings.token, gist.id, {
    [MANIFEST]: {
      content: manifestText({ snapshots: [...nextRemote.values()], deleted: plan.deleted }),
    },
  });

  // Read again: the canvas tab may have saved while the network calls ran.
  const index = new Map((await readIndex()).map((s) => [s.id, s]));
  const plannedAt = new Map(local.snapshots.map((s) => [s.id, revisionOf(s)]));
  const isUntouched = (id: string) => {
    const current = index.get(id);
    return (current ? revisionOf(current) : undefined) === plannedAt.get(id);
  };

  for (const { meta, data } of downloads) {
    if (!isUntouched(meta.id)) continue;
    const prev = index.get(meta.id);
    const prevData = prev ? await getSnapshotData(meta.id) : null;
    if (prev && prevData && prev.fingerprint !== meta.fingerprint) {
      await recordVersion({
        snapshotId: meta.id,
        data: prevData,
        savedAt: prev.updatedAt,
        fingerprint: prev.fingerprint,
        isAutosave: false,
      });
    }
    await chrome.storage.local.set({ [dataKey(meta.id)]: data });
    await chrome.storage.local.remove(thumbKey(meta.id));
    index.set(meta.id, meta);
    result.downloaded++;
  }
  for (const id of plan.removeLocal) {
    if (!isUntouched(id)) continue;
    index.delete(id);
    await chrome.storage.local.remove([dataKey(id), thumbKey(id)]);
    await takeHistory(id);
    result.removed++;
  }

  await writeIndex([...index.values()]);
  await writeDeleted({ ...(await readDeleted()), ...plan.deleted });
  await setSyncSettings({
    ...settings,
    gistId: gist.id,
    gistUrl: gist.html_url,
    syncedAt: Date.now(),
  });
  return result;
}
