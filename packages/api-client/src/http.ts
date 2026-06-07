/**
 * Cookie-aware fetch mutator shared by the generated client AND the hand-written
 * client. Always sends the BFF session cookie (credentials: "include"); never
 * touches localStorage — tokens stay server-side per the architecture brief.
 */
let API_BASE = (import.meta as { env?: Record<string, string> }).env?.VITE_API_BASE ?? "";

export function setApiBase(base: string) {
  API_BASE = base.replace(/\/$/, "");
}
export function getApiBase() {
  return API_BASE;
}

export class ApiError extends Error {
  constructor(
    public status: number,
    public statusText: string,
    public body: unknown,
  ) {
    super(`API ${status} ${statusText}`);
    this.name = "ApiError";
  }
}

export interface RequestConfig {
  url: string;
  method: string;
  params?: Record<string, unknown>;
  data?: unknown;
  headers?: Record<string, string>;
  signal?: AbortSignal;
}

function buildUrl(url: string, params?: Record<string, unknown>) {
  const full = `${API_BASE}${url}`;
  if (!params) return full;
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null) qs.append(k, String(v));
  }
  const s = qs.toString();
  return s ? `${full}?${s}` : full;
}

/** orval mutator entrypoint */
export async function customFetch<T>(config: RequestConfig): Promise<T> {
  const res = await fetch(buildUrl(config.url, config.params), {
    method: config.method.toUpperCase(),
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(config.headers ?? {}),
    },
    body: config.data !== undefined ? JSON.stringify(config.data) : undefined,
    signal: config.signal,
  });

  const text = await res.text();
  const body = text ? safeJson(text) : undefined;
  if (!res.ok) throw new ApiError(res.status, res.statusText, body);
  return body as T;
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}
