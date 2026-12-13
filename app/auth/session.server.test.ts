import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { newRequestState, runWithRequestState, type Tokens } from "../api/tokens.server";
import { homeFor, primaryRole } from "./auth";
import { currentSession, nextPath, requireRole } from "./session.server";

const later = (minutes: number) => new Date(Date.now() + minutes * 60_000).toISOString();
const tokens: Tokens = {
  accessToken: "access",
  accessTokenExpiresAt: later(15),
  refreshToken: "refresh",
  refreshTokenExpiresAt: later(60),
};
const me = (roles: string[]) =>
  new Response(JSON.stringify({ id: 7, email: "an@example.com", fullName: "Nguyễn An", roles }), {
    headers: { "Content-Type": "application/json" },
  });

const fetchMock = vi.fn<typeof fetch>();
beforeEach(() => {
  process.env.SEVENT_DATA_MODE = "api";
  process.env.SEVENT_API_URL = "http://api.test/api";
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  delete process.env.SEVENT_DATA_MODE;
  fetchMock.mockReset();
  vi.unstubAllGlobals();
});

describe("landing page (FR-CM-01)", () => {
  it("sends management accounts to their area and personal accounts to /events", () => {
    expect(homeFor(["Admin"])).toBe("/admin/events");
    expect(homeFor(["Organiser"])).toBe("/organiser/events");
    expect(homeFor(["Staff", "Participant"])).toBe("/events");
    expect(homeFor(["Speaker", "Participant"])).toBe("/events");
    expect(homeFor(["Staff"])).toBe("/staff/sessions");
    expect(primaryRole(["Speaker", "Staff"])).toBe("Staff");
  });

  it("only follows internal returnTo targets", () => {
    const at = (search: string) => new Request("http://fe/login" + search);
    expect(nextPath(at("?returnTo=%2Fevents%2F3%3Fsession%3D5"), ["Participant"])).toBe(
      "/events/3?session=5",
    );
    expect(nextPath(at("?returnTo=%2F%2Fevil.example"), ["Admin"])).toBe("/admin/events");
    expect(nextPath(at("?returnTo=%2Flogout"), ["Participant"])).toBe("/events");
  });
});

describe("requireRole with several roles (FR-CM-05)", () => {
  const run = <T>(work: () => Promise<T>) =>
    runWithRequestState(newRequestState({ ...tokens }), work);
  const area = new URL("http://fe/staff/sessions");

  it("admits any role of the account and reports the area role", async () => {
    fetchMock.mockImplementation(async () => me(["Staff", "Participant"]));
    const actor = await run(() => requireRole(new Request(area), area, "Staff"));
    expect(actor).toMatchObject({ id: 7, role: "Staff", roles: ["Staff", "Participant"] });
    const participant = await run(() => requireRole(new Request(area), area, "Participant"));
    expect(participant.role).toBe("Participant");
  });

  it("sends other roles to /403", async () => {
    fetchMock.mockImplementation(async () => me(["Participant"]));
    const thrown = await run(() => requireRole(new Request(area), area, "Staff")).catch(
      (caught: unknown) => caught,
    );
    expect((thrown as Response).headers.get("Location")).toBe("/403");
  });

  it("asks guests to sign in and remembers the page", async () => {
    const thrown = await runWithRequestState(newRequestState(null), () =>
      requireRole(new Request(area), area, "Staff"),
    ).catch((caught: unknown) => caught);
    expect((thrown as Response).headers.get("Location")).toBe(
      "/login?returnTo=%2Fstaff%2Fsessions",
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("reads /auth/me once per request", async () => {
    fetchMock.mockImplementation(async () => me(["Participant"]));
    await run(async () => {
      await Promise.all([currentSession(new Request(area)), currentSession(new Request(area))]);
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("treats a session that cannot be refreshed as expired, not as an error", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 401 }));
    const session = await run(() => currentSession(new Request(area)));
    expect(session).toEqual({ user: null, expired: true });
  });
});
