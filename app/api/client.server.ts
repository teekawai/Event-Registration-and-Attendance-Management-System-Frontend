import { redirect } from "react-router";
import { ManagementError, type Page, type Problem } from "../management/contracts";
import { defaultLang, type Lang } from "../i18n/lang";
import common from "../i18n/messages/common";
import { apiUrl } from "./config.server";
import { requestState, setTokens, type RequestState, type Tokens } from "./tokens.server";

// Paged response of the API (api-contract.md mục 1.5).
export type ApiPage<T> = {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
};

export type Query = URLSearchParams | Record<string, string | number | boolean | null | undefined>;

export type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "DELETE";
  query?: Query;
  json?: unknown;
  form?: FormData;
  // Caller abort (for example the browser request); a timeout is always added.
  signal?: AbortSignal;
  timeoutMs?: number;
  // Public endpoints (#1–#3a) are called without the access token.
  anonymous?: boolean;
  // When the session can no longer be refreshed: redirect to /login (FR-CM-02, default) or throw a 401 error.
  onExpired?: "redirect" | "error";
  // Browser IP sent as X-Forwarded-For, so the API rate limit of #1/#2 counts per user, not per FE server.
  forwardedFor?: string | null;
};

export type ApiFile = { body: Uint8Array; type: string; name: string };

// Refresh slightly before the access token expires (BR-03: 15 minutes).
const refreshMargin = 30_000;
// A backend that does not answer counts as a network failure, not as a hanging page.
export const defaultTimeoutMs = 10_000;
export const sessionExpiredMessage = common.vi.sessionExpired;
export const networkMessage = common.vi.network;

// Language of the request being served; Vietnamese outside a request.
const currentLang = () => requestState()?.lang ?? defaultLang;

export function toPage<T, U = T>(
  result: ApiPage<T>,
  map: (item: T) => U = (item) => item as unknown as U,
): Page<U> {
  return {
    items: result.items.map(map),
    total: result.totalCount,
    page: result.page,
    pageSize: result.pageSize,
  };
}

// Browser IP of a request behind Caddy: Caddy replaces any client-sent X-Forwarded-For with the real address.
// Without Caddy (local dev) there is no header and the API sees the FE server address.
export function clientIp(request: Request): string | null {
  const last = request.headers.get("X-Forwarded-For")?.split(",").pop()?.trim();
  return last || null;
}

export function buildUrl(path: string, query?: Query) {
  const url = new URL(apiUrl() + (path.startsWith("/") ? path : "/" + path));
  const entries =
    query instanceof URLSearchParams ? Array.from(query) : Object.entries(query ?? {});
  for (const [key, value] of entries) {
    if (value !== undefined && value !== null && value !== "")
      url.searchParams.append(key, String(value));
  }
  return url;
}

// Maps an API error body to ManagementError; field messages keep the first entry of each field.
// Vietnamese keeps the Backend title/detail. English cannot show them (they are Vietnamese only),
// so it picks the message by `code`, then by status; field messages stay verbatim.
export function problemError(
  status: number,
  problem: Problem | null,
  lang: Lang = defaultLang,
): ManagementError {
  const t = common[lang];
  const fields: Record<string, string> = {};
  for (const [field, messages] of Object.entries(problem?.errors ?? {})) {
    if (Array.isArray(messages) && messages[0]) fields[field] = messages[0];
  }
  const message =
    lang === "vi"
      ? problem?.title || problem?.detail || t.statusMessages[status] || t.serverFallback
      : (problem?.code && Object.hasOwn(t.codeMessages, problem.code)
          ? t.codeMessages[problem.code]
          : undefined) ||
        t.statusMessages[status] ||
        t.serverFallback;
  return new ManagementError(
    status,
    message,
    fields,
    problem?.code ?? undefined,
    problem ?? undefined,
  );
}

async function readProblem(response: Response): Promise<Problem | null> {
  if (!/json/i.test(response.headers.get("Content-Type") ?? "")) return null;
  try {
    const body: unknown = await response.json();
    return typeof body === "object" && body !== null ? (body as Problem) : null;
  } catch {
    return null;
  }
}

async function send(
  url: URL,
  init: RequestInit,
  caller?: AbortSignal,
  timeoutMs = defaultTimeoutMs,
): Promise<Response> {
  const timeout = AbortSignal.timeout(timeoutMs);
  const signal = caller ? AbortSignal.any([caller, timeout]) : timeout;
  try {
    return await fetch(url, { ...init, signal });
  } catch (error) {
    // Only the caller's own abort propagates; refused connections and timeouts read as network errors.
    if (caller?.aborted) throw error;
    throw new ManagementError(503, common[currentLang()].network, {}, "NETWORK_ERROR");
  }
}

const expiresSoon = (at: string) => Date.parse(at) - refreshMargin <= Date.now();

// POST /auth/refresh (#3a). Shared by concurrent loaders of the same request; no rotation (BR-03).
export function refreshTokens(state: RequestState): Promise<Tokens | null> {
  const current = state.tokens;
  if (!current) return Promise.resolve(null);
  state.refreshing ??= (async () => {
    if (expiresSoon(current.refreshTokenExpiresAt)) {
      setTokens(state, null, true);
      return null;
    }
    const response = await send(buildUrl("/auth/refresh"), {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: current.refreshToken }),
    });
    if (response.status === 400 || response.status === 401) {
      setTokens(state, null, true);
      return null;
    }
    if (!response.ok)
      throw problemError(response.status, await readProblem(response), currentLang());
    const body = (await response.json()) as { accessToken: string; accessTokenExpiresAt: string };
    const tokens = {
      ...current,
      accessToken: body.accessToken,
      accessTokenExpiresAt: body.accessTokenExpiresAt,
    };
    setTokens(state, tokens);
    return tokens;
  })().finally(() => {
    state.refreshing = undefined;
  });
  return state.refreshing;
}

async function authorize(state: RequestState | undefined, anonymous: boolean) {
  if (anonymous || !state?.tokens) return null;
  if (expiresSoon(state.tokens.accessTokenExpiresAt))
    return (await refreshTokens(state))?.accessToken ?? null;
  return state.tokens.accessToken;
}

// FR-CM-02: once refreshing fails every call signs the user out and asks to sign in again.
function expired(state: RequestState, options: RequestOptions): never {
  if (options.onExpired === "error")
    throw new ManagementError(401, common[state.lang].sessionExpired, {}, "UNAUTHORIZED");
  const search = new URLSearchParams({ returnTo: state.returnTo, expired: "1" });
  throw redirect("/login?" + search, { headers: { "Cache-Control": "no-store" } });
}

async function request(path: string, options: RequestOptions = {}): Promise<Response> {
  const state = requestState();
  const url = buildUrl(path, options.query);
  const attempt = async (token: string | null) => {
    const headers = new Headers({ Accept: "application/json, application/problem+json, */*" });
    let body: BodyInit | undefined;
    if (options.form) body = options.form;
    else if (options.json !== undefined) {
      headers.set("Content-Type", "application/json");
      body = JSON.stringify(options.json);
    }
    if (token) headers.set("Authorization", "Bearer " + token);
    if (options.forwardedFor) headers.set("X-Forwarded-For", options.forwardedFor);
    const method = options.method ?? (body ? "POST" : "GET");
    return send(url, { method, headers, body }, options.signal, options.timeoutMs);
  };

  const signedIn = Boolean(state?.tokens) && !options.anonymous;
  const token = await authorize(state, Boolean(options.anonymous));
  if (signedIn && !token && state) expired(state, options);
  let response = await attempt(token);
  // The token may expire between the check and the call: refresh once and retry.
  if (response.status === 401 && token && state) {
    const refreshed =
      state.tokens?.accessToken !== token ? state.tokens : await refreshTokens(state);
    if (refreshed) response = await attempt(refreshed.accessToken);
  }
  if (response.status === 401 && token && state) {
    setTokens(state, null, true);
    expired(state, options);
  }
  if (!response.ok) throw problemError(response.status, await readProblem(response), currentLang());
  return response;
}

// JSON call; returns undefined for empty responses (204).
export async function api<T>(path: string, options?: RequestOptions): Promise<T> {
  const response = await request(path, options);
  const text = response.status === 204 ? "" : await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

// File download: keeps the bytes, content type and file name chosen by the API.
export async function apiFile(path: string, options?: RequestOptions): Promise<ApiFile> {
  const response = await request(path, options);
  const disposition = response.headers.get("Content-Disposition") ?? "";
  const encoded = /filename\*=UTF-8''([^;]+)/i.exec(disposition)?.[1];
  const plain = /filename="?([^";]+)"?/i.exec(disposition)?.[1];
  let name = plain ?? "download";
  if (encoded) {
    try {
      name = decodeURIComponent(encoded);
    } catch {
      // keep the plain file name
    }
  }
  return {
    body: new Uint8Array(await response.arrayBuffer()),
    type: response.headers.get("Content-Type") ?? "application/octet-stream",
    name: name.replace(/[\\/\r\n"]/g, "_"),
  };
}
