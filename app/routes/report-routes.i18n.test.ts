import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ManagementError } from "../management/contracts";

const importRegistrations = vi.fn();
const exportReport = vi.fn();
vi.mock("../auth/session.server", () => ({
  currentSession: vi.fn(async () => ({
    user: { id: 1, email: "admin@example.com", fullName: "Admin", role: "Admin", roles: ["Admin"] },
    expired: false,
    unverified: false,
  })),
  rolesOf: (user: { roles: string[] }) => user.roles,
  sessionUnverifiedMessage: "unused",
}));
vi.mock("../reports/gateway.server", () => ({
  reportingGateway: () => ({ importRegistrations, exportReport }),
}));

const importRoute = await import("./report-import");
const download = await import("./report-download");
const dashboard = await import("./management-dashboard");

const request = (url: string, cookie?: string, init: RequestInit = {}) =>
  new Request(url, { ...init, headers: cookie ? { Cookie: cookie } : {} });
const post = (cookie?: string) =>
  ({
    request: request("http://fe.test/report-import/5", cookie, { method: "POST" }),
    params: { eventId: "5" },
    context: undefined,
  }) as never;

beforeEach(() => {
  importRegistrations.mockReset();
  exportReport.mockReset();
});
afterEach(() => vi.unstubAllGlobals());

describe("report-import messages", () => {
  const uncertain = (message: string) => ({ uncertain: true, message });

  it.each([
    [
      undefined,
      "Chưa xác định được kết quả nhập. Hãy tải lại danh sách đăng ký và kiểm tra trước khi nhập lại.",
    ],
    [
      "sevent_lang=en",
      "The result of the import could not be determined. Reload the registration list and check it before importing again.",
    ],
  ])("says the import result is unknown (cookie %s)", async (cookie, message) => {
    importRegistrations.mockRejectedValueOnce(new ManagementError(503, "x", {}, "NETWORK_ERROR"));
    expect(await importRoute.action(post(cookie))).toEqual(uncertain(message));
  });

  it("uses the page language in the browser-side fallback", async () => {
    const failing = (() => Promise.reject(new Error("offline"))) as never;
    vi.stubGlobal("document", { documentElement: { lang: "en" } });
    expect(await importRoute.clientAction({ serverAction: failing } as never)).toMatchObject({
      uncertain: true,
      message: expect.stringContaining("could not be determined"),
    });
    vi.stubGlobal("document", { documentElement: { lang: "vi" } });
    expect(await importRoute.clientAction({ serverAction: failing } as never)).toMatchObject({
      message: expect.stringContaining("Chưa xác định được"),
    });
  });

  it.each([
    [undefined, "Chọn tệp để nhập."],
    ["sevent_lang=en", "Choose a file to import."],
  ])("answers a GET with the file hint (cookie %s)", async (cookie, message) => {
    const response = importRoute.loader({
      request: request("http://fe.test/report-import/5", cookie),
    } as never);
    expect(response.status).toBe(405);
    expect(await response.json()).toMatchObject({ errors: [{ field: "file", message }] });
  });
});

describe("report-download messages", () => {
  it("explains a reversed date range in English", async () => {
    const url = new URL(
      "http://fe.test/report-files/summary?from=2026-12-05&to=2026-12-01&format=csv",
    );
    const thrown = await download
      .loader({
        request: request(url.href, "sevent_lang=en"),
        url,
        params: { kind: "summary" },
      } as never)
      .catch((error: unknown) => error);
    expect(thrown).toMatchObject({
      init: { status: 400 },
      data: { message: "Invalid date range. The start date must be on or before the end date." },
    });
    expect(exportReport).not.toHaveBeenCalled();
  });
});

describe("dashboard page title", () => {
  const args = (lang: string) => ({ matches: [{ id: "root", loaderData: { lang } }] }) as never;

  it("follows the language", () => {
    expect(dashboard.meta(args("en"))).toEqual([{ title: "Statistics | SEvent" }]);
    expect(dashboard.meta(args("vi"))).toEqual([{ title: "Thống kê | SEvent" }]);
  });
});
