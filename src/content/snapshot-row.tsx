import { useEffect, useState } from "react";
import { listVersions, type Version } from "../lib/history";
import type { SnapshotMeta } from "../lib/storage";
import { formatWhen, plural } from "./format";

type Props = {
  snapshot: SnapshotMeta;
  thumb: string | undefined;
  isActive: boolean;
  isBusy: boolean;
  folderListId: string;
  onRestore: (snapshot: SnapshotMeta) => void;
  onDelete: (snapshot: SnapshotMeta) => void;
  onMove: (snapshot: SnapshotMeta, folder: string) => void;
  onRestoreVersion: (snapshot: SnapshotMeta, version: Version) => void;
};

const linkButton =
  "cursor-pointer border-0 bg-transparent p-0 text-[11px] text-[#89b4fa] hover:underline disabled:cursor-not-allowed disabled:opacity-40";

export const SnapshotRow = ({
  snapshot,
  thumb,
  isActive,
  isBusy,
  folderListId,
  onRestore,
  onDelete,
  onMove,
  onRestoreVersion,
}: Props) => {
  const [panel, setPanel] = useState<"history" | "folder" | null>(null);
  const [versions, setVersions] = useState<Version[] | null>(null);
  const [folder, setFolder] = useState("");

  useEffect(() => {
    if (panel !== "history") return;
    let isCancelled = false;
    void listVersions(snapshot.id)
      .then((list) => !isCancelled && setVersions(list))
      .catch(() => !isCancelled && setVersions([]));
    return () => {
      isCancelled = true;
    };
  }, [panel, snapshot]);

  return (
    <div
      className={`shrink-0 rounded-lg border bg-[#313244] p-2 ${isActive ? "border-[#89b4fa]/50" : "border-white/5"}`}
    >
      <div className="flex items-center gap-2">
        <div className="h-[44px] w-[70px] shrink-0 overflow-hidden rounded-md bg-white/90">
          {thumb && (
            <img src={thumb} alt="" className="size-full object-cover" draggable={false} />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate font-medium text-[#f5c2e7]" title={snapshot.label}>
            {snapshot.label}
          </div>
          <div className="mt-0.5 text-[11px] text-[#6c7086]">
            {formatWhen(snapshot.updatedAt)}
            {snapshot.imageCount > 0 && ` · ${plural(snapshot.imageCount, "image")}`}
          </div>
          <div className="mt-0.5 flex items-center gap-2">
            <button
              type="button"
              className={linkButton}
              aria-expanded={panel === "history"}
              onClick={() => setPanel(panel === "history" ? null : "history")}
            >
              History
            </button>
            <button
              type="button"
              className={`${linkButton} min-w-0 truncate`}
              aria-expanded={panel === "folder"}
              title={snapshot.folder ? "Change folder" : "Put in a folder"}
              onClick={() => {
                setFolder(snapshot.folder ?? "");
                setPanel(panel === "folder" ? null : "folder");
              }}
            >
              {snapshot.folder ?? "Folder"}
            </button>
          </div>
        </div>
        <div className="flex flex-col gap-1">
          <button
            type="button"
            disabled={isBusy}
            className="cursor-pointer rounded-md border-0 bg-[#a6e3a1] px-2 py-1 text-[11px] font-semibold text-[#11111b] hover:bg-[#b8f2b3] disabled:cursor-not-allowed disabled:opacity-40"
            onClick={() => onRestore(snapshot)}
          >
            Restore
          </button>
          <button
            type="button"
            disabled={isBusy}
            className="cursor-pointer rounded-md border border-[rgba(243,139,168,0.35)] bg-transparent px-2 py-1 text-[11px] font-semibold text-[#f38ba8] hover:bg-[rgba(243,139,168,0.12)] disabled:cursor-not-allowed disabled:opacity-40"
            onClick={() => onDelete(snapshot)}
          >
            Delete
          </button>
        </div>
      </div>
      {panel === "folder" && (
        <form
          className="mt-2 flex gap-1.5"
          onSubmit={(e) => {
            e.preventDefault();
            onMove(snapshot, folder);
            setPanel(null);
          }}
        >
          <input
            aria-label="Folder name"
            list={folderListId}
            value={folder}
            onChange={(e) => setFolder(e.target.value)}
            placeholder="Folder name, empty for none"
            autoFocus
            autoComplete="off"
            className="box-border min-w-0 flex-1 rounded-md border border-white/10 bg-[#181825] px-2 py-1 text-[12px] text-[#cdd6f4] outline-none focus:border-[#89b4fa]"
          />
          <button type="submit" disabled={isBusy} className={linkButton}>
            Move
          </button>
        </form>
      )}
      {panel === "history" && (
        <ul className="mb-0 mt-2 flex max-h-32 list-none flex-col gap-1 overflow-y-auto p-0 text-[11px] text-[#a6adc8]">
          {versions?.length === 0 && <li>No earlier versions yet.</li>}
          {versions?.map((version) => (
            <li key={version.id} className="flex items-center justify-between gap-2">
              <span>
                {formatWhen(version.savedAt)}
                {version.imageCount > 0 && ` · ${plural(version.imageCount, "image")}`}
              </span>
              <button
                type="button"
                disabled={isBusy}
                className={linkButton}
                onClick={() => onRestoreVersion(snapshot, version)}
              >
                Restore version
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
