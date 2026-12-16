import { AsyncLocalStorage } from "node:async_hooks";
import { defaultLang, type Lang } from "../i18n/lang";

// Tokens of the signed-in user (api-contract.md mục 1.2). They live in an HttpOnly cookie and never reach the browser.
export type Tokens = {
  accessToken: string;
  accessTokenExpiresAt: string;
  refreshToken: string;
  refreshTokenExpiresAt: string;
};

// Per-request state shared by every loader and action of one request.
export type RequestState = {
  tokens: Tokens | null;
  // Set when tokens were refreshed, issued or cleared, so the middleware rewrites the cookie.
  changed: boolean;
  // The session existed but can no longer be refreshed (BR-03).
  expired: boolean;
  // Page to come back to after signing in again (FR-CM-02).
  returnTo: string;
  // Language of the request, for messages built outside a loader (API errors).
  lang: Lang;
  refreshing?: Promise<Tokens | null>;
  me?: Promise<unknown>;
};

const storage = new AsyncLocalStorage<RequestState>();

export function newRequestState(
  tokens: Tokens | null,
  expired = false,
  returnTo = "/",
  lang: Lang = defaultLang,
): RequestState {
  return { tokens, changed: false, expired, returnTo, lang };
}

// Path of the page behind a document or data request (`/events.data?_routes=…` → `/events`).
export function pagePath(request: Request) {
  const url = new URL(request.url);
  url.searchParams.delete("_routes");
  const path = url.pathname.replace(/\/_root\.data$/, "/").replace(/\.data$/, "") || "/";
  return path + url.search;
}

export function runWithRequestState<T>(state: RequestState, work: () => T) {
  return storage.run(state, work);
}

export function requestState() {
  return storage.getStore();
}

export function setTokens(state: RequestState, tokens: Tokens | null, expired = false) {
  state.tokens = tokens;
  state.changed = true;
  state.expired = expired;
  if (!tokens) state.me = undefined;
}

export const isTokens = (value: unknown): value is Tokens =>
  typeof value === "object" &&
  value !== null &&
  ["accessToken", "accessTokenExpiresAt", "refreshToken", "refreshTokenExpiresAt"].every(
    (key) => typeof (value as Record<string, unknown>)[key] === "string",
  );
