import { createCookie } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { newRequestState, runWithRequestState, type Tokens } from "../api/tokens.server";
import { homeFor, primaryRole } from "./auth";
import {
  currentSession,
  nextPath,
  requireRole,
  sessionMiddleware,
  sessionUnverifiedMessage,
  signIn,
  signUp,
} from "./session.server";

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
    expect(session).toEqual({ user: null, expired: true, unverified: false });
  });
});

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": status < 400 ? "application/json" : "application/problem+json" },
  });
const sessionCookie = createCookie("sevent_session");
const cookieHeader = async (value: unknown) => (await sessionCookie.serialize(value)).split(";")[0];
const readCookie = (response: Response) => sessionCookie.parse(response.headers.get("Set-Cookie"));
const page = (cookie?: string, path = "/events") =>
  new Request("http://fe" + path, cookie ? { headers: { Cookie: cookie } } : undefined);

describe("sessionMiddleware", () => {
  it("leaves guests without a cookie untouched", async () => {
    const response = await sessionMiddleware(page(), async () => new Response("ok"));
    expect(response.headers.get("Set-Cookie")).toBeNull();
  });

  it("saves a refreshed access token in the cookie", async () => {
    const stale = { ...tokens, accessToken: "stale", accessTokenExpiresAt: later(-1) };
    fetchMock.mockImplementation(async (input) =>
      String(input).endsWith("/auth/refresh")
        ? json({ accessToken: "fresh", accessTokenExpiresAt: later(15) })
        : me(["Participant"]),
    );
    const response = await sessionMiddleware(page(await cookieHeader(stale)), async () => {
      expect((await currentSession(page())).user?.email).toBe("an@example.com");
      return new Response("ok");
    });
    expect(await readCookie(response)).toMatchObject({
      accessToken: "fresh",
      refreshToken: "refresh",
    });
    // The cookie outlives the refresh token so an expired session is still recognised (FR-CM-02).
    const expires = /Expires=([^;]+)/.exec(response.headers.get("Set-Cookie") ?? "")?.[1];
    expect(Date.parse(expires!)).toBeGreaterThan(Date.parse(tokens.refreshTokenExpiresAt));
  });

  it("reports an expired refresh token and clears the cookie", async () => {
    const old = { ...tokens, refreshTokenExpiresAt: later(-1) };
    const response = await sessionMiddleware(page(await cookieHeader(old)), async () => {
      expect(await currentSession(page())).toEqual({
        user: null,
        expired: true,
        unverified: false,
      });
      return new Response("ok");
    });
    expect(response.headers.get("Set-Cookie")).toMatch(/^sevent_session=; Max-Age=0/);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("clears a cookie it cannot read", async () => {
    const response = await sessionMiddleware(
      page("sevent_session=garbage"),
      async () => new Response("ok"),
    );
    expect(response.headers.get("Set-Cookie")).toMatch(/^sevent_session=; Max-Age=0/);
  });

  it("sets Secure only when the request arrived over HTTPS (issue #25)", async () => {
    const setCookie = async (request: Request) => {
      const response = await sessionMiddleware(request, async () => new Response("ok"));
      return response.headers.get("Set-Cookie") ?? "";
    };
    const garbage = (url: string, headers: Record<string, string> = {}) =>
      new Request(url, { headers: { Cookie: "sevent_session=garbage", ...headers } });
    expect(await setCookie(garbage("http://fe/events"))).not.toMatch(/;\s*Secure/i);
    expect(await setCookie(garbage("https://fe/events"))).toMatch(/;\s*Secure/i);
    expect(await setCookie(garbage("http://fe/events", { "X-Forwarded-Proto": "https" }))).toMatch(
      /;\s*Secure/i,
    );
    expect(
      await setCookie(garbage("http://fe/events", { "X-Forwarded-Proto": " HTTPS , http" })),
    ).toMatch(/;\s*Secure/i);
    expect(
      await setCookie(garbage("http://fe/events", { "X-Forwarded-Proto": "http, https" })),
    ).not.toMatch(/;\s*Secure/i);
  });

  it("keeps the cookie and reports an unverified session when the API is unreachable", async () => {
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));
    const response = await sessionMiddleware(page(await cookieHeader(tokens)), async () => {
      expect(await currentSession(page())).toEqual({
        user: null,
        expired: false,
        unverified: true,
      });
      const area = new URL("http://fe/staff/sessions");
      const thrown = await requireRole(new Request(area), area, "Staff").catch(
        (caught: unknown) => caught,
      );
      expect(thrown).toMatchObject({
        data: { message: sessionUnverifiedMessage },
        init: { status: 503 },
      });
      return new Response("ok");
    });
    expect(response.headers.get("Set-Cookie")).toBeNull();
  });

  it("stores the tokens issued at sign-in and follows returnTo", async () => {
    fetchMock.mockResolvedValueOnce(
      json({
        ...tokens,
        user: { id: 7, email: "an@example.com", fullName: "An", roles: ["Participant"] },
      }),
    );
    const login = page(undefined, "/login?returnTo=%2Fme%2Fregistrations");
    const response = await sessionMiddleware(login, async () => {
      const result = await signIn(login, "an@example.com", "An2026xx");
      return result instanceof Response ? result : new Response(null, { status: 500 });
    });
    expect(response.headers.get("Location")).toBe("/me/registrations");
    expect(await readCookie(response)).toMatchObject({
      accessToken: "access",
      refreshToken: "refresh",
    });
    expect(new Headers(fetchMock.mock.calls[0][1]?.headers).get("Authorization")).toBeNull();
  });
});

describe("sign-in and sign-up failures", () => {
  const inSession = <T>(work: () => Promise<T>) => runWithRequestState(newRequestState(null), work);
  const input = {
    fullName: "Phạm Lan",
    email: "lan@example.com",
    password: "Lan2026xx",
    phone: "",
    activationCode: "",
  };

  it("shows the API message for wrong credentials (BR-02)", async () => {
    fetchMock.mockResolvedValueOnce(
      json(
        {
          status: 401,
          code: "INVALID_CREDENTIALS",
          title: "Email hoặc mật khẩu không đúng.",
          errors: null,
        },
        401,
      ),
    );
    expect(await inSession(() => signIn(page(), "lan@example.com", "sai12345"))).toEqual({
      status: 401,
      message: "Email hoặc mật khẩu không đúng.",
    });
  });

  it("puts a taken email on the email field (FR-PA-01 3a)", async () => {
    fetchMock.mockResolvedValueOnce(
      json({ status: 409, code: "CONFLICT", title: "Email đã được sử dụng." }, 409),
    );
    expect(await inSession(() => signUp(page(), input))).toEqual({
      status: 409,
      errors: { email: "Email đã được sử dụng." },
    });
  });

  it("asks for the activation code of a prepared account (FR-PA-01 3b)", async () => {
    fetchMock.mockResolvedValueOnce(
      json(
        {
          status: 400,
          code: "VALIDATION_FAILED",
          title: "Dữ liệu không hợp lệ.",
          errors: { activationCode: ["Cần nhập đúng mã kích hoạt 8 ký tự."] },
        },
        400,
      ),
    );
    expect(await inSession(() => signUp(page(), { ...input, activationCode: "ZZZZZZZZ" }))).toEqual(
      {
        status: 400,
        errors: { activationCode: "Cần nhập đúng mã kích hoạt 8 ký tự." },
      },
    );
    expect(JSON.parse(String(fetchMock.mock.calls[0][1]?.body))).toMatchObject({
      activationCode: "ZZZZZZZZ",
      phone: null,
    });
  });

  it("forwards the browser IP and shows the rate limit message (429)", async () => {
    fetchMock.mockResolvedValueOnce(
      json(
        {
          status: 429,
          code: "TOO_MANY_REQUESTS",
          title: "Bạn thao tác quá nhanh, vui lòng thử lại sau ít phút.",
          errors: null,
        },
        429,
      ),
    );
    const login = new Request("http://fe/login", {
      headers: { "X-Forwarded-For": "203.0.113.10" },
    });
    expect(await inSession(() => signIn(login, "lan@example.com", "sai12345"))).toEqual({
      status: 429,
      message: "Bạn thao tác quá nhanh, vui lòng thử lại sau ít phút.",
    });
    expect(new Headers(fetchMock.mock.calls[0][1]?.headers).get("X-Forwarded-For")).toBe(
      "203.0.113.10",
    );
  });

  it("does not invent an X-Forwarded-For without a proxy (local dev)", async () => {
    fetchMock.mockResolvedValueOnce(
      json({ status: 409, code: "CONFLICT", title: "Email đã được sử dụng." }, 409),
    );
    await inSession(() => signUp(page(), input));
    expect(new Headers(fetchMock.mock.calls[0][1]?.headers).get("X-Forwarded-For")).toBeNull();
  });
});
