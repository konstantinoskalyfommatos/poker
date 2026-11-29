export type Params = Record<string, string | number | boolean | undefined | null>;

const BASE_URL = import.meta.env.VITE_API_BASE ?? "/api";

/** Build the URL, dropping empty params so the API sees "not filtered". */
function buildUrl(path: string, params: Params = {}): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") {
      search.set(key, String(value));
    }
  }
  const query = search.toString();
  return `${BASE_URL}${path}${query ? `?${query}` : ""}`;
}

async function request<T>(
  method: "GET" | "POST",
  path: string,
  params?: Params,
  signal?: AbortSignal,
): Promise<T> {
  const response = await fetch(buildUrl(path, params), { method, signal });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.detail ?? `${response.status} ${response.statusText}`);
  }
  return (await response.json()) as T;
}

export function getJson<T>(path: string, params?: Params, signal?: AbortSignal) {
  return request<T>("GET", path, params, signal);
}

export function postJson<T>(path: string) {
  return request<T>("POST", path);
}
