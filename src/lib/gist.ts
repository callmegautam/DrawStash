const API = "https://api.github.com";
const GISTS_PER_PAGE = 100;
const MAX_GIST_PAGES = 10;

export interface GistFile {
  content?: string;
  truncated?: boolean;
  raw_url: string;
}

export interface Gist {
  id: string;
  html_url: string;
  truncated?: boolean;
  files: Record<string, GistFile>;
}

export type GistChanges = Record<string, { content: string } | null>;

export class GistError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

function describe(status: number): string {
  if (status === 401) return "GitHub rejected the token. Check it and connect again.";
  if (status === 403 || status === 429) {
    return "GitHub refused the request: the token lacks gist access or the rate limit is used up.";
  }
  return `GitHub request failed (${status}).`;
}

async function request<T>(token: string, path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    ...init,
    cache: "no-store",
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "X-GitHub-Api-Version": "2022-11-28",
    },
  });
  if (!res.ok) throw new GistError(describe(res.status), res.status);
  return (await res.json()) as T;
}

export function getGist(token: string, id: string): Promise<Gist> {
  return request<Gist>(token, `/gists/${encodeURIComponent(id)}`);
}

export async function findGist(token: string, filename: string): Promise<string | null> {
  for (let page = 1; page <= MAX_GIST_PAGES; page++) {
    const gists = await request<Gist[]>(token, `/gists?per_page=${GISTS_PER_PAGE}&page=${page}`);
    const match = gists.find((g) => filename in g.files);
    if (match) return match.id;
    if (gists.length < GISTS_PER_PAGE) break;
  }
  return null;
}

export function createGist(
  token: string,
  description: string,
  files: GistChanges,
): Promise<Gist> {
  return request<Gist>(token, "/gists", {
    method: "POST",
    body: JSON.stringify({ description, public: false, files }),
  });
}

export async function updateGist(token: string, id: string, files: GistChanges): Promise<void> {
  await request<Gist>(token, `/gists/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify({ files }),
  });
}

export async function readGistFile(file: GistFile): Promise<string> {
  if (!file.truncated && file.content !== undefined) return file.content;
  // Raw URLs are unguessable and need no token, so none is sent to that host.
  const res = await fetch(file.raw_url, { cache: "no-store" });
  if (!res.ok) throw new GistError(describe(res.status), res.status);
  return res.text();
}
