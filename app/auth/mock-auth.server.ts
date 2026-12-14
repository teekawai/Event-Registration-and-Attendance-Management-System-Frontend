import { randomUUID, scryptSync, timingSafeEqual } from "node:crypto";
import { createCookie, redirect } from "react-router";
import { roleHome, type Role } from "./auth";
import { isSecureRequest } from "./secure-cookie.server";

type User = { email: string; fullName: string; role: Role };
type Account = User & { salt: string; passwordHash: Buffer | null; phone?: string; organization?: string; id: number; createdAt: string };
type Session = { user: User; accessUntil: number; refreshUntil: number };

const minute = 60_000;
const accessLifetime = 15 * minute;
const refreshLifetime = 24 * 60 * minute;
const accounts = new Map<string, Account>();
const sessions = new Map<string, Session>();
const cookie = createCookie("sevent_mock_session", {
  httpOnly: true,
  path: "/",
  sameSite: "lax",
  maxAge: (refreshLifetime * 2) / 1000,
});

function mockEnabled() {
  return import.meta.env.DEV || process.env.SEVENT_ENABLE_MOCK_AUTH === "true";
}

let nextAccountId = 1;

function createAccount(user: User, password: string, phone?: string, organization?: string) {
  const salt = randomUUID();
  const account = {
    ...user, salt, passwordHash: scryptSync(password, salt, 64), phone, organization,
    id: nextAccountId++, createdAt: new Date().toISOString(),
  };
  accounts.set(user.email, account);
  return account;
}

function publicAccount({ id, email, fullName, role, phone, organization, createdAt }: Account) {
  return { id, email, fullName, role, phone, organization, createdAt };
}

export function mockAccounts() {
  return Array.from(accounts.values(), publicAccount);
}

// Seeded demo accounts are created lazily, so their emails stay reserved before seeding.
const reservedEmail = /^(?:admin|organiser[1-3]|participant[12])@sevent\.local$/;

export function createImportedParticipants(profiles: { email: string; fullName: string; phone?: string }[]) {
  if (!profiles.length) return [];
  const emails = new Set(profiles.map(profile => profile.email));
  if (!mockEnabled() || emails.size !== profiles.length ||
    profiles.some(profile => reservedEmail.test(profile.email) || accounts.has(profile.email))) {
    throw new Error("Invalid mock import account batch");
  }
  // Imported accounts have no password until an onboarding flow is defined by the backend.
  const createdAt = new Date().toISOString();
  return profiles.map(profile => {
    const account: Account = { ...profile, id: nextAccountId++, createdAt, role: "Participant", salt: "", passwordHash: null };
    accounts.set(account.email, account);
    return publicAccount(account);
  });
}

export function createMockAccount(user: User, password: string, phone?: string, organization?: string) {
  if (!mockEnabled()) throw new Error("Mock authentication is disabled");
  if (reservedEmail.test(user.email) || accounts.has(user.email)) return null;
  return publicAccount(createAccount(user, password, phone, organization));
}

export function seedMockParticipants() {
  if (!mockEnabled()) return [];
  const people: [fullName: string, phone?: string][] = [["Trần Mai", "0912345678"], ["Đỗ An"]];
  return people.map(([fullName, phone], index) => {
    const email = `participant${index + 1}@sevent.local`;
    const account = accounts.get(email) ?? createAccount({ email, fullName, role: "Participant" }, "participant123", phone);
    return publicAccount(account);
  });
}

export function seedMockOrganisers() {
  if (!mockEnabled()) return [];
  return ["CLB Công nghệ", "Trung tâm việc làm", "CLB Thiết kế"].map((organization, index) => {
    const email = `organiser${index + 1}@sevent.local`;
    const account = accounts.get(email) ?? createAccount({
      email, fullName: ["Nguyễn Minh An", "Trần Hải Yến", "Lê Hoàng Nam"][index], role: "Organiser",
    }, "organiser123", index === 0 ? "0901234567" : undefined, organization);
    return publicAccount(account);
  });
}

export function authenticate(email: string, password: string): User | null {
  if (!mockEnabled()) throw new Error("Mock authentication is disabled");
  if (!accounts.has("admin@sevent.local")) {
    createAccount({ email: "admin@sevent.local", fullName: "Admin", role: "Admin" }, "admin");
  }
  if (/^organiser[1-3]@sevent\.local$/.test(email)) seedMockOrganisers();
  if (/^participant[12]@sevent\.local$/.test(email)) seedMockParticipants();

  const account = accounts.get(email);
  if (!account?.passwordHash || !timingSafeEqual(scryptSync(password, account.salt, 64), account.passwordHash)) {
    return null;
  }
  return { email: account.email, fullName: account.fullName, role: account.role };
}

export function registerParticipant(email: string, password: string, fullName: string, phone: string) {
  if (!mockEnabled()) throw new Error("Mock authentication is disabled");
  if (reservedEmail.test(email) || accounts.has(email)) return null;
  const user = { email, fullName, role: "Participant" } satisfies User;
  createAccount(user, password, phone);
  return user;
}

async function sessionId(request: Request): Promise<string | null> {
  const value: unknown = await cookie.parse(request.headers.get("Cookie"));
  return typeof value === "string" ? value : null;
}

export async function currentSession(request: Request) {
  if (!mockEnabled()) return { user: null, expired: false };
  const id = await sessionId(request);
  const session = id ? sessions.get(id) : undefined;
  const now = Date.now();
  if (!session || session.refreshUntil <= now) {
    if (id) sessions.delete(id);
    return { user: null, expired: Boolean(id) };
  }
  // Simulate refreshing the access session before retrying the user lookup.
  if (session.accessUntil <= now) {
    session.accessUntil = Math.min(now + accessLifetime, session.refreshUntil);
  }
  return { user: session.user, expired: false };
}

export async function clearSession(request: Request) {
  const id = await sessionId(request);
  if (id) sessions.delete(id);
  return cookie.serialize("", { maxAge: 0, secure: isSecureRequest(request) });
}

export async function startSession(request: Request, user: User) {
  const previous = await sessionId(request);
  if (previous) sessions.delete(previous);
  const id = randomUUID();
  const now = Date.now();
  for (const [key, session] of sessions) {
    if (session.refreshUntil <= now) sessions.delete(key);
  }
  sessions.set(id, { user, accessUntil: now + accessLifetime, refreshUntil: now + refreshLifetime });

  const from = new URL(request.url).searchParams.get("returnTo");
  const candidate = from?.startsWith("/") && !from.startsWith("//")
    ? new URL(from, "https://sevent.invalid")
    : null;
  const valid = candidate?.origin === "https://sevent.invalid" && !candidate.pathname.startsWith("//") &&
    !["/login", "/register", "/logout"].includes(candidate.pathname.replace(/\/+$/, "").toLowerCase());
  const next = valid ? candidate.pathname + candidate.search + candidate.hash : roleHome[user.role];

  return redirect(next, { headers: { "Set-Cookie": await cookie.serialize(id, { secure: isSecureRequest(request) }), "Cache-Control": "no-store" } });
}

export async function requireRole(request: Request, url: URL, role: Role) {
  const { user, expired } = await currentSession(request);
  if (!user) {
    const search = new URLSearchParams({ returnTo: url.pathname + url.search });
    if (expired) search.set("expired", "1");
    throw redirect("/login?" + search, {
      headers: { "Cache-Control": "no-store", "Set-Cookie": await clearSession(request) },
    });
  }
  if (user.role !== role) throw redirect("/403");
  return user;
}
