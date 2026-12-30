import { useEffect, useState, type FormEvent } from "react";
import { formatWhen } from "../content/format";
import {
  getSyncSettings,
  setSyncSettings,
  syncNow,
  type SyncResult,
  type SyncSettings,
} from "../lib/sync";

const TOKEN_URL = "https://github.com/settings/tokens/new?scopes=gist&description=ExcaliSave";

const button =
  "cursor-pointer rounded-lg border border-white/15 bg-[#313244] px-3 py-2 text-sm font-semibold hover:bg-[#45475a] disabled:cursor-not-allowed disabled:opacity-40";

// Firefox asks the user before data leaves the browser; Chrome has no such grant.
async function hasDataConsent(): Promise<boolean> {
  if (!navigator.userAgent.includes("Firefox")) return true;
  return chrome.permissions.request({
    data_collection: ["authenticationInfo", "websiteContent"],
  } as chrome.permissions.Permissions);
}

function summary({ uploaded, downloaded, removed, tooLarge }: SyncResult): string {
  const counts = `Synced: ${uploaded} uploaded, ${downloaded} downloaded, ${removed} removed.`;
  if (tooLarge.length === 0) return counts;
  return `${counts} Too large to sync (over 10 MB): ${tooLarge.join(", ")}.`;
}

export const Options = () => {
  const [settings, setSettings] = useState<SyncSettings | null>(null);
  const [token, setToken] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void getSyncSettings()
      .then(setSettings)
      .catch((err) => setError(String(err)));
  }, []);

  async function run(task: () => Promise<void>) {
    setIsBusy(true);
    setError(null);
    setMessage(null);
    try {
      await task();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSettings(await getSyncSettings());
      setIsBusy(false);
    }
  }

  async function sync() {
    const result = await syncNow();
    setMessage(summary(result));
  }

  async function handleConnect(e: FormEvent) {
    e.preventDefault();
    if (!(await hasDataConsent())) {
      setError("Sync needs your permission to send saves to GitHub.");
      return;
    }
    await run(async () => {
      await setSyncSettings({ token: token.trim() });
      setToken("");
      await sync();
    });
  }

  return (
    <main className="mx-auto flex max-w-lg flex-col gap-4 p-6 text-sm leading-relaxed">
      <h1 className="m-0 text-xl font-semibold text-[#cba6f7]">ExcaliSave sync</h1>
      <p className="m-0">
        Sync your saves between browsers through a gist in your own GitHub account. It is a secret
        gist: not listed, but anyone who has its link can read it, so do not sync drawings that must
        stay private. Version history stays on this device.
      </p>
      {settings ? (
        <>
          <p className="m-0 text-[#a6adc8]">
            {settings.syncedAt ? `Last synced ${formatWhen(settings.syncedAt)}.` : "Not synced yet."}{" "}
            {settings.gistUrl && (
              <a
                className="text-[#89b4fa]"
                href={settings.gistUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                Open gist
              </a>
            )}
          </p>
          <div className="flex gap-2">
            <button type="button" className={button} disabled={isBusy} onClick={() => void run(sync)}>
              {isBusy ? "Syncing..." : "Sync now"}
            </button>
            <button
              type="button"
              className={button}
              disabled={isBusy}
              onClick={() => void run(() => setSyncSettings(null))}
            >
              Disconnect
            </button>
          </div>
        </>
      ) : (
        <form className="flex flex-col gap-2" onSubmit={(e) => void handleConnect(e)}>
          <label className="flex flex-col gap-1">
            GitHub token with the gist scope only
            <input
              type="password"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              autoComplete="off"
              required
              className="rounded-lg border border-white/10 bg-[#1e1e2e] px-2.5 py-2 outline-none focus:border-[#89b4fa]"
            />
          </label>
          <a className="text-[#89b4fa]" href={TOKEN_URL} target="_blank" rel="noopener noreferrer">
            Create a token
          </a>
          <button type="submit" className={button} disabled={isBusy || !token.trim()}>
            {isBusy ? "Connecting..." : "Connect and sync"}
          </button>
        </form>
      )}
      {error && (
        <p role="alert" className="m-0 text-[#f38ba8]">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="m-0 text-[#a6e3a1]">
          {message}
        </p>
      )}
    </main>
  );
};
