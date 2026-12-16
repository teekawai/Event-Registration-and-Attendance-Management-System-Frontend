import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ManagementError } from "../management/contracts";
import { api, apiFile, clientIp, networkMessage, problemError, toPage } from "./client.server";
import { newRequestState, pagePath, runWithRequestState, type Tokens } from "./tokens.server";

const later = (minutes: number) => new Date(Date.now() + minutes * 60_000).toISOString();
const tokens = (accessMinutes: number, refreshMinutes = 60 * 24): Tokens => ({
  accessToken: "access-old",
  accessTokenExpiresAt: later(accessMinutes),
  refreshToken: "refresh",
  refreshTokenExpiresAt: later(refreshMinutes),
});
const json = (body: unknown, status = 200, type = "application/json") =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": type } });

// A backend that never answers; like fetch, it rejects as soon as the signal is (or was) aborted.
const hang: typeof fetch = (_input, init) =>
  new Promise((_resolve, reject) => {
    const signal = init?.signal;
    if (signal?.aborted) reject(signal.reason);
    signal?.addEventListener("abort", () => reject(signal.reason));
  });
const fetchMock = vi.fn<typeof fetch>();
beforeEach(() => {
  process.env.SEVENT_API_URL = "http://api.test/api";
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
});

describe("problemError", () => {
  it("keeps the code, the first message of each field and the raw problem", () => {
    const problem = {
      status: 400,
      title: "Dữ liệu không hợp lệ.",
      code: "XML_INVALID",
      stage: "Schema" as const,
      errors: { "rows[3].email": ["Email không hợp lệ.", "Thừa"], file: ["Sai XSD"] },
      xmlErrors: [{ line: 4, column: 2, row: 3, field: "email", message: "Email không hợp lệ." }],
    };
    const error = problemError(400, problem);
    expect(error).toMatchObject({
      status: 400,
      message: "Dữ liệu không hợp lệ.",
      code: "XML_INVALID",
    });
    expect(error.fields).toEqual({ "rows[3].email": "Email không hợp lệ.", file: "Sai XSD" });
    expect(error.problem?.xmlErrors?.[0].row).toBe(3);
  });

  it("falls back to an English message per code or status", () => {
    expect(problemError(403, null, "en").message).toBe("You do not have permission to do this.");
    expect(problemError(500, { title: "Lỗi" } as never, "en").message).toBe(
      "The server could not process the request.",
    );
    expect(problemError(422, { code: "constructor", title: "x" } as never, "en").message).toBe(
      "This action is not valid for the current status.",
    );
  });

  it("falls back to a Vietnamese message per status", () => {
    expect(problemError(403, null).message).toBe("Bạn không có quyền thực hiện thao tác này.");
    expect(problemError(500, null).code).toBeUndefined();
  });
});

describe("api", () => {
  it("maps ProblemDetails responses to ManagementError", async () => {
    fetchMock.mockResolvedValueOnce(
      json(
        {
          status: 409,
          code: "ALREADY_REGISTERED",
          title: "Bạn đã đăng ký phiên này.",
          errors: null,
        },
        409,
        "application/problem+json",
      ),
    );
    const error = await api("/sessions/1/registrations", { method: "POST" }).catch(
      (caught: unknown) => caught,
    );
    expect(error).toBeInstanceOf(ManagementError);
    expect(error).toMatchObject({
      status: 409,
      code: "ALREADY_REGISTERED",
      message: "Bạn đã đăng ký phiên này.",
    });
  });

  const conflict = () =>
    json(
      { status: 409, code: "ALREADY_REGISTERED", title: "Bạn đã đăng ký phiên này." },
      409,
      "application/problem+json",
    );
  const inLang = <T>(lang: "vi" | "en", work: () => Promise<T>) =>
    runWithRequestState(newRequestState(null, false, "/", lang), work);

  it("shows the English message by code when the request language is English", async () => {
    fetchMock.mockResolvedValueOnce(conflict());
    const error = await inLang("en", () =>
      api("/sessions/1/registrations", { method: "POST" }).catch((caught: unknown) => caught),
    );
    expect(error).toMatchObject({
      status: 409,
      code: "ALREADY_REGISTERED",
      message: "You have already registered for this session.",
    });
  });

  it("falls back to the status message in English and keeps field errors verbatim", async () => {
    fetchMock.mockResolvedValueOnce(
      json(
        {
          status: 409,
          code: "SOMETHING_NEW",
          title: "Trùng.",
          errors: { email: ["Email đã dùng."] },
        },
        409,
        "application/problem+json",
      ),
    );
    const error = await inLang("en", () =>
      api("/users", { method: "POST" }).catch((caught: unknown) => caught),
    );
    expect(error).toMatchObject({
      message: "The data is duplicated or still in use.",
      fields: { email: "Email đã dùng." },
    });
  });

  it("keeps the Vietnamese title in Vietnamese", async () => {
    fetchMock.mockResolvedValueOnce(conflict());
    const error = await inLang("vi", () =>
      api("/sessions/1/registrations", { method: "POST" }).catch((caught: unknown) => caught),
    );
    expect(error).toMatchObject({ message: "Bạn đã đăng ký phiên này." });
  });

  it("reports network failures in the request language", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("fetch failed"));
    await expect(inLang("en", () => api("/events"))).rejects.toMatchObject({
      code: "NETWORK_ERROR",
      message: expect.stringContaining("Could not reach"),
    });
  });

  it("reports network failures as unconfirmed", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("fetch failed"));
    await expect(api("/events")).rejects.toMatchObject({
      status: 503,
      code: "NETWORK_ERROR",
      message: networkMessage,
    });
  });

  it("does not send the access token to anonymous endpoints", async () => {
    fetchMock.mockResolvedValueOnce(json({ accessToken: "a" }));
    await runWithRequestState(newRequestState(tokens(15)), () =>
      api("/auth/login", { method: "POST", json: {}, anonymous: true }),
    );
    expect(new Headers(fetchMock.mock.calls[0][1]?.headers).get("Authorization")).toBeNull();
  });

  it("treats a backend that does not answer in time as a network error", async () => {
    fetchMock.mockImplementationOnce(hang);
    await expect(api("/events", { timeoutMs: 20 })).rejects.toMatchObject({
      status: 503,
      code: "NETWORK_ERROR",
    });
  });

  it("lets the caller's own abort through", async () => {
    const controller = new AbortController();
    fetchMock.mockImplementationOnce(hang);
    const pending = api("/events", { signal: controller.signal });
    controller.abort();
    await expect(pending).rejects.not.toBeInstanceOf(ManagementError);
  });

  it("builds the URL under the /api prefix and returns undefined for 204", async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));
    await expect(
      api("/categories/3", { method: "DELETE", query: { q: "", page: 2 } }),
    ).resolves.toBeUndefined();
    expect(String(fetchMock.mock.calls[0][0])).toBe("http://api.test/api/categories/3?page=2");
  });

  it("refreshes an expiring access token once for concurrent calls", async () => {
    const state = newRequestState(tokens(0));
    fetchMock.mockImplementation(async (input, init) => {
      if (String(input).endsWith("/auth/refresh")) {
        expect(JSON.parse(String(init?.body))).toEqual({ refreshToken: "refresh" });
        return json({ accessToken: "access-new", accessTokenExpiresAt: later(15) });
      }
      expect(new Headers(init?.headers).get("Authorization")).toBe("Bearer access-new");
      return json([]);
    });
    await runWithRequestState(state, () =>
      Promise.all([api("/me/registrations"), api("/me/certificates")]),
    );
    expect(
      fetchMock.mock.calls.filter(([input]) => String(input).endsWith("/auth/refresh")),
    ).toHaveLength(1);
    expect(state).toMatchObject({
      changed: true,
      tokens: { accessToken: "access-new", refreshToken: "refresh" },
    });
  });

  it("signs out and redirects to /login when the refresh token is rejected", async () => {
    const state = newRequestState(tokens(0), false, "/me/registrations?page=2");
    fetchMock.mockResolvedValueOnce(
      json({ status: 401, code: "UNAUTHORIZED" }, 401, "application/problem+json"),
    );
    const thrown = await runWithRequestState(state, () => api("/me/registrations")).catch(
      (caught: unknown) => caught,
    );
    expect(thrown).toBeInstanceOf(Response);
    expect((thrown as Response).headers.get("Location")).toBe(
      "/login?returnTo=%2Fme%2Fregistrations%3Fpage%3D2&expired=1",
    );
    expect(state).toMatchObject({ tokens: null, expired: true, changed: true });
  });

  it("can report an expired session as a 401 error instead of redirecting", async () => {
    const state = newRequestState(tokens(15));
    fetchMock.mockResolvedValue(json({ status: 401 }, 401, "application/problem+json"));
    await expect(
      runWithRequestState(state, () => api("/auth/me", { onExpired: "error" })),
    ).rejects.toMatchObject({
      status: 401,
    });
    expect(state.tokens).toBeNull();
  });
});

describe("apiFile", () => {
  it("keeps bytes, content type and the file name chosen by the API", async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(new Uint8Array([0xef, 0xbb, 0xbf, 0x41]), {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition":
            "attachment; filename=report.csv; filename*=UTF-8''b%C3%A1o-c%C3%A1o.csv",
        },
      }),
    );
    const file = await apiFile("/reports/export", { query: { format: "csv" } });
    expect(file).toMatchObject({ type: "text/csv; charset=utf-8", name: "báo-cáo.csv" });
    expect(Array.from(file.body)).toEqual([0xef, 0xbb, 0xbf, 0x41]);
  });
});

describe("helpers", () => {
  it("converts the API page to the screen page", () => {
    expect(
      toPage({ items: [1, 2], page: 2, pageSize: 2, totalCount: 5, totalPages: 3 }, (n) => n * 10),
    ).toEqual({
      items: [10, 20],
      total: 5,
      page: 2,
      pageSize: 2,
    });
  });

  it("derives the page path of data requests", () => {
    expect(pagePath(new Request("http://fe/events/3.data?_routes=root&session=5"))).toBe(
      "/events/3?session=5",
    );
    expect(pagePath(new Request("http://fe/_root.data"))).toBe("/");
  });

  it("reads the browser IP set by Caddy, keeping the last hop", () => {
    const ip = (value?: string) =>
      clientIp(
        new Request("http://fe/login", value ? { headers: { "X-Forwarded-For": value } } : {}),
      );
    expect(ip("203.0.113.10")).toBe("203.0.113.10");
    expect(ip("10.0.0.1, 203.0.113.10")).toBe("203.0.113.10");
    expect(ip()).toBeNull();
  });

  it("maps the rate limit to a message in English (429)", () => {
    expect(
      problemError(429, { code: "TOO_MANY_REQUESTS", title: "x" } as never, "en").message,
    ).toBe("Too many attempts, please try again in a few minutes.");
  });
});
