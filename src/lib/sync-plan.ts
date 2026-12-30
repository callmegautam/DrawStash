import type { SnapshotMeta } from "./storage";

export interface SyncState {
  snapshots: SnapshotMeta[];
  deleted: Record<string, number>;
}

export interface SyncPlan {
  upload: string[];
  download: SnapshotMeta[];
  removeLocal: string[];
  removeRemote: string[];
  deleted: Record<string, number>;
}

export function revisionOf(meta: SnapshotMeta): number {
  return Math.max(meta.updatedAt, meta.movedAt ?? 0);
}

/** Newest change wins per save; a delete wins unless the save changed after it. */
export function planSync(local: SyncState, remote: SyncState): SyncPlan {
  const plan: SyncPlan = {
    upload: [],
    download: [],
    removeLocal: [],
    removeRemote: [],
    deleted: {},
  };
  const localById = new Map(local.snapshots.map((s) => [s.id, s]));
  const remoteById = new Map(remote.snapshots.map((s) => [s.id, s]));
  const ids = new Set([
    ...localById.keys(),
    ...remoteById.keys(),
    ...Object.keys(local.deleted),
    ...Object.keys(remote.deleted),
  ]);

  for (const id of ids) {
    const mine = localById.get(id);
    const theirs = remoteById.get(id);
    const mineAt = mine ? revisionOf(mine) : -1;
    const theirsAt = theirs ? revisionOf(theirs) : -1;
    const deletedAt = Math.max(local.deleted[id] ?? -1, remote.deleted[id] ?? -1);

    if (deletedAt >= 0 && deletedAt >= Math.max(mineAt, theirsAt)) {
      plan.deleted[id] = deletedAt;
      if (mine) plan.removeLocal.push(id);
      if (theirs) plan.removeRemote.push(id);
    } else if (mineAt > theirsAt) {
      plan.upload.push(id);
    } else if (theirs && theirsAt > mineAt) {
      plan.download.push(theirs);
    }
  }
  return plan;
}
