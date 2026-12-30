import type { CanvasData } from "./excalidraw";

const MAX_VERSIONS = 20;
// Keeps autosave from pushing every manual version out of the capped history.
const AUTOSAVE_GAP_MS = 10 * 60_000;

export interface Version {
  id: string;
  savedAt: number;
  recordedAt: number;
  fingerprint: string;
  imageCount: number;
}

export interface History {
  versions: Version[];
  data: Record<string, CanvasData>;
}

const listKey = (snapshotId: string) => `versions:${snapshotId}`;
const dataKey = (versionId: string) => `ver:${versionId}`;

export async function listVersions(snapshotId: string): Promise<Version[]> {
  const key = listKey(snapshotId);
  const res = await chrome.storage.local.get(key);
  return (res[key] as Version[] | undefined) ?? [];
}

export async function getVersionData(versionId: string): Promise<CanvasData | null> {
  const key = dataKey(versionId);
  const res = await chrome.storage.local.get(key);
  return (res[key] as CanvasData | undefined) ?? null;
}

interface RecordVersionInput {
  snapshotId: string;
  data: CanvasData;
  savedAt: number;
  fingerprint: string;
  isAutosave: boolean;
}

export async function recordVersion(input: RecordVersionInput): Promise<void> {
  const { snapshotId, data, savedAt, fingerprint, isAutosave } = input;
  const versions = await listVersions(snapshotId);
  const newest = versions[0];
  if (newest?.fingerprint === fingerprint) return;
  if (isAutosave && newest && Date.now() - newest.recordedAt < AUTOSAVE_GAP_MS) return;

  const version: Version = {
    id: crypto.randomUUID(),
    savedAt,
    recordedAt: Date.now(),
    fingerprint,
    imageCount: Object.keys(data.files).length,
  };
  const next = [version, ...versions];
  await chrome.storage.local.set({
    [dataKey(version.id)]: data,
    [listKey(snapshotId)]: next.slice(0, MAX_VERSIONS),
  });
  const dropped = next.slice(MAX_VERSIONS).map((v) => dataKey(v.id));
  if (dropped.length > 0) await chrome.storage.local.remove(dropped);
}

export async function takeHistory(snapshotId: string): Promise<History> {
  const versions = await listVersions(snapshotId);
  const data: Record<string, CanvasData> = {};
  for (const version of versions) {
    const versionData = await getVersionData(version.id);
    if (versionData) data[version.id] = versionData;
  }
  await chrome.storage.local.remove([
    listKey(snapshotId),
    ...versions.map((v) => dataKey(v.id)),
  ]);
  return { versions, data };
}

export async function putHistory(snapshotId: string, history: History): Promise<void> {
  if (history.versions.length === 0) return;
  const entries = Object.entries(history.data).map(([id, data]) => [dataKey(id), data]);
  await chrome.storage.local.set({
    ...Object.fromEntries(entries),
    [listKey(snapshotId)]: history.versions,
  });
}
