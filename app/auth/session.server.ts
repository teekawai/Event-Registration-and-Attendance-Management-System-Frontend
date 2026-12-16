import { createCookie, data, redirect } from "react-router";
import { api, clientIp } from "../api/client.server";
import { apiUrl, dataMode } from "../api/config.server";
import {
  isTokens,
  newRequestState,
  pagePath,
  requestState,
  runWithRequestState,
  setTokens,
  type RequestState,
  type Tokens,
} from "../api/tokens.server";
import auth from "../i18n/messages/auth";
import common from "../i18n/messages/common";
import { langOf, tFor } from "../i18n/lang.server";
import { ManagementError, type Actor } from "../management/contracts";
import { homeFor, isRole, primaryRole, type Role } from "./auth";
import * as mock from "./mock-auth.server";
import { isSecureRequest } from "./secure-cookie.server";

// Single entry point for sign-in state; routes and layouts never import mock-auth.server.ts directly.
// Mock mode keeps the in-memory accounts; API mode calls #1–#3a (api-contract.md mục 1.2, BR-03).

export type AuthFailure = { status: number; message?: string; errors?: Record<string, string> };
export type SignUpInput = {
  fullName: string;
  email: string;
  password: string;
  phone: string;
  activationCode: string;
};

// `unverified`: the API could not be reached, so the session is neither confirmed nor dropped.
export type SessionState = { user: Actor | null; expired: boolean; unverified: boolean };

// Vietnamese text; loaders pick the language of the request with `tFor(request, common)`.
export const sessionUnverifiedMessage = common.vi.sessionUnverified;

type AuthUser = { id: number; email: string; fullName: string; roles: string[] };
type AuthResponse = Tokens & { user: AuthUser };

const noStore = { "Cache-Control": "no-store" };
// The cookie outlives the refresh token (7 days, BR-03) so an expired session can still be
// recognised and reported as expired (FR-CM-02) instead of looking like a guest.
const cookieGraceMs = 7 * 24 * 3_600_000;
const unverified = Symbol("unverified");

const cookie = createCookie("sevent_session", {
  httpOnly: true,
  path: "/",
  sameSite: "lax",
});

export const rolesOf = (actor: Actor): Role[] => actor.roles ?? [actor.role];

function actorFrom(user: AuthUser): Actor {
  const roles = user.roles.filter(isRole);
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    roles,
    role: primaryRole(roles),
  };
}

const withRoles = <T extends Actor>(user: T): T & { roles: Role[] } => ({
  ...user,
  roles: rolesOf(user),
});

function apiState(): RequestState {
  const state = requestState();
  if (!state) throw new Error("Session middleware is not active for this request.");
  return state;
}

// Same rule as the mock session: only internal paths other than the auth pages.
export function nextPath(request: Request, roles: readonly Role[]) {
  const from = new URL(request.url).searchParams.get("returnTo");
  const candidate =
    from?.startsWith("/") && !from.startsWith("//")
      ? new URL(from, "https://sevent.invalid")
      : null;
  const valid =
    candidate?.origin === "https://sevent.invalid" &&
    !candidate.pathname.startsWith("//") &&
    !["/login", "/register", "/logout"].includes(
      candidate.pathname.replace(/\/+$/, "").toLowerCase(),
    );
  return valid ? candidate.pathname + candidate.search + candidate.hash : homeFor(roles);
}

async function writeCookie(request: Request, response: Response, state: RequestState) {
  const tokens = state.tokens;
  const secure = isSecureRequest(request);
  const value = tokens
    ? await cookie.serialize(tokens, {
        expires: new Date(Date.parse(tokens.refreshTokenExpiresAt) + cookieGraceMs),
        secure,
      })
    : await cookie.serialize("", { maxAge: 0, secure });
  try {
    response.headers.append("Set-Cookie", value);
    return response;
  } catch {
    // Immutable headers (e.g. a proxied response): copy before adding the cookie.
    const copy = new Response(response.body, response);
    copy.headers.append("Set-Cookie", value);
    return copy;
  }
}

// Root middleware: loads the tokens of this request, lets loaders share and refresh them,
// then rewrites the cookie when they changed.
export async function sessionMiddleware(request: Request, next: () => Promise<Response>) {
  if (dataMode() !== "api") return next();
  apiUrl(); // fail loudly on a missing or invalid SEVENT_API_URL
  const stored: unknown = await cookie.parse(request.headers.get("Cookie"));
  const present = /(?:^|;\s*)sevent_session=/.test(request.headers.get("Cookie") ?? "");
  const returnTo = pagePath(request);
  const lang = langOf(request);
  let state = newRequestState(isTokens(stored) ? stored : null, false, returnTo, lang);
  if (state.tokens && Date.parse(state.tokens.refreshTokenExpiresAt) <= Date.now()) {
    state = newRequestState(null, true, returnTo, lang);
    state.changed = true;
  } else if (present && !state.tokens) {
    state.changed = true;
  }
  const response = await runWithRequestState(state, next);
  return state.changed ? writeCookie(request, response, state) : response;
}

export async function currentSession(request: Request): Promise<SessionState> {
  if (dataMode() !== "api") {
    const { user, expired } = await mock.currentSession(request);
    return { user: user && withRoles(user), expired, unverified: false };
  }
  const state = apiState();
  if (!state.tokens) return { user: null, expired: state.expired, unverified: false };
  // Guests may browse public pages, so an expired session reads as "signed out" here instead of redirecting.
  // An unreachable API keeps the cookie and reports the session as unverified (guide mục 2).
  state.me ??= api<AuthUser>("/auth/me", { onExpired: "error" }).then(actorFrom, (error) => {
    if (error instanceof ManagementError && error.status === 401) return null;
    if (
      error instanceof ManagementError &&
      (error.code === "NETWORK_ERROR" || error.status >= 500)
    ) {
      return unverified;
    }
    throw error;
  });
  const me = (await state.me) as Actor | null | typeof unverified;
  if (me === unverified) return { user: null, expired: false, unverified: true };
  return { user: me, expired: !me && state.expired, unverified: false };
}

export async function requireRole(
  request: Request,
  url: URL,
  role: Role,
): Promise<Actor & { roles: Role[] }> {
  if (dataMode() !== "api")
    return { ...withRoles(await mock.requireRole(request, url, role)), role };
  const { user, expired, unverified: offline } = await currentSession(request);
  if (offline)
    throw data(
      { message: tFor(request, common).sessionUnverified },
      { status: 503, headers: noStore },
    );
  if (!user) {
    const search = new URLSearchParams({ returnTo: url.pathname + url.search });
    if (expired) search.set("expired", "1");
    throw redirect("/login?" + search, { headers: noStore });
  }
  if (!rolesOf(user).includes(role)) throw redirect("/403");
  return { ...withRoles(user), role };
}

function failure(error: unknown, emailOnConflict: boolean): AuthFailure {
  if (!(error instanceof ManagementError)) throw error;
  const errors = { ...error.fields };
  if (emailOnConflict && error.status === 409 && !errors.email) errors.email = error.message;
  return Object.keys(errors).length
    ? { status: error.status, errors }
    : { status: error.status, message: error.message };
}

async function begin(request: Request, auth: AuthResponse) {
  const { user, ...tokens } = auth;
  setTokens(apiState(), tokens);
  return redirect(nextPath(request, actorFrom(user).roles ?? []), { headers: noStore });
}

export async function signIn(
  request: Request,
  email: string,
  password: string,
): Promise<Response | AuthFailure> {
  if (dataMode() !== "api") {
    const user = mock.authenticate(email, password);
    return user
      ? mock.startSession(request, user)
      : { status: 401, message: tFor(request, auth).badCredentials };
  }
  try {
    const auth = await api<AuthResponse>("/auth/login", {
      method: "POST",
      json: { email, password },
      anonymous: true,
      forwardedFor: clientIp(request),
    });
    return await begin(request, auth);
  } catch (error) {
    return failure(error, false);
  }
}

// #1 creates a Participant, or activates an account prepared by an Organiser when `activationCode` matches (BR-08).
export async function signUp(
  request: Request,
  input: SignUpInput,
): Promise<Response | AuthFailure> {
  if (dataMode() !== "api") {
    const user = mock.registerParticipant(input.email, input.password, input.fullName, input.phone);
    return user
      ? mock.startSession(request, user)
      : { status: 409, errors: { email: tFor(request, auth).emailTaken } };
  }
  try {
    const auth = await api<AuthResponse>("/auth/register", {
      method: "POST",
      anonymous: true,
      forwardedFor: clientIp(request),
      json: {
        fullName: input.fullName,
        email: input.email,
        password: input.password,
        phone: input.phone || null,
        activationCode: input.activationCode || null,
      },
    });
    return await begin(request, auth);
  } catch (error) {
    return failure(error, true);
  }
}

// Logout has no endpoint: the tokens are dropped (api-contract.md mục 2, BR-03).
export async function signOut(request: Request): Promise<Record<string, string>> {
  if (dataMode() !== "api") return { "Set-Cookie": await mock.clearSession(request) };
  setTokens(apiState(), null);
  return {};
}
