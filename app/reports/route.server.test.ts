import { beforeEach, describe, expect, it, vi } from "vitest";
import { ManagementError } from "../management/contracts";
import type { ReportingGateway } from "./contracts";

const session = vi.fn();
const gateway = {
  report: vi.fn<ReportingGateway["report"]>(),
  details: vi.fn<ReportingGateway["details"]>(),
};
vi.mock("../auth/session.server", () => ({
  currentSession: (request: Request) => session(request),
  rolesOf: (user: { roles?: string[]; role: string }) => user.roles ?? [user.role],
  sessionUnverifiedMessage: "Chưa xác nhận được phiên.",
}));
vi.mock("./gateway.server", () => ({ reportingGateway: () => gateway }));

const { fileResponse, loadReport, reportActor } = await import("./route.server");

const actor = { role: "Admin", email: "admin@example.com", fullName: "Admin" } as const;
const kpis = {
  totalRegistrations: 0,
  attendanceRate: null,
  cancellationRate: null,
  fillRate: null,
  waitlisted: 0,
  averageRating: null,
  absent: 0,
  certificatesIssued: 0,
};
const group = {
  id: 7,
  label: "Hội thảo",
  total: 0,
  Confirmed: 0,
  Waitlisted: 0,
  Cancelled: 0,
  Attended: 0,
  Absent: 0,
  capacity: 0,
  attendanceRate: null,
  cancellationRate: null,
  fillRate: null,
  averageRating: null,
  certificatesIssued: 0,
};
const query = (extra: Record<string, string> = {}) =>
  new URLSearchParams({ from: "2026-11-01", to: "2026-11-30", ...extra });
const request = new Request("http://fe.test/management/dashboard");
const redirectTo = (location: string) =>
  new Response(null, { status: 302, headers: { Location: location } });

beforeEach(() => {
  session.mockReset();
  gateway.report.mockReset().mockResolvedValue({ kpis, groups: [group], trend: [] });
  gateway.details.mockReset();
});

describe("reportActor", () => {
  it("answers 503 with the offline message, not 401, when the session cannot be verified", async () => {
    session.mockResolvedValue({ user: null, expired: false, unverified: true });
    const thrown = await reportActor(request).catch((error: unknown) => error);
    expect(thrown).toMatchObject({
      init: { status: 503 },
      data: { message: "Chưa xác nhận được phiên." },
    });
  });

  it("keeps 401 for guests and 403 for other roles", async () => {
    session.mockResolvedValue({ user: null, expired: false, unverified: false });
    await expect(reportActor(request)).rejects.toMatchObject({ status: 401 });
    session.mockResolvedValue({
      user: { ...actor, role: "Staff", roles: ["Staff"] },
      expired: false,
      unverified: false,
    });
    await expect(reportActor(request)).rejects.toMatchObject({ status: 403 });
  });
});

describe("fileResponse", () => {
  it("strips header-breaking characters from the file name sent to Content-Disposition", () => {
    const response = fileResponse({
      name: 'a"; x=y\r\nSet-Cookie: s=1/../b.csv',
      type: "text/csv",
      body: new Uint8Array([1]),
    });
    const disposition = response.headers.get("Content-Disposition")!;
    expect(disposition).toMatch(/^attachment; filename="[\w.-]+"$/);
    expect(disposition).not.toMatch(/[\r\n]/);
    expect(response.headers.get("Set-Cookie")).toBeNull();
    expect(response.headers.get("X-Content-Type-Options")).toBe("nosniff");
  });

  it("falls back to a default name when nothing usable is left", () => {
    expect(
      fileResponse({ name: "", type: "text/plain", body: "x" }).headers.get("Content-Disposition"),
    ).toBe('attachment; filename="download"');
  });
});

describe("loadReport", () => {
  it("reports a changed group when the drilled row is no longer in the table", async () => {
    const result = await loadReport(request, actor, query({ detailGroup: "99" }));
    expect(result.detail).toBeUndefined();
    expect(result.detailError).toBe("Nhóm đã thay đổi. Hãy tải lại bảng và thử lại.");
    expect(gateway.details).not.toHaveBeenCalled();
  });

  it("shows the API message when the drill-down fails and keeps the table", async () => {
    gateway.details.mockRejectedValue(new ManagementError(404, "Không tìm thấy nhóm."));
    const result = await loadReport(request, actor, query({ detailGroup: "7" }));
    expect(result.report).toBeDefined();
    expect(result.detailError).toBe("Không tìm thấy nhóm.");
    gateway.details.mockRejectedValue(new Error("boom"));
    expect((await loadReport(request, actor, query({ detailGroup: "7" }))).detailError).toBe(
      "Không tải được chi tiết. Hãy tải lại bảng và thử lại.",
    );
  });

  it("rethrows a Response such as the sign-in redirect, from the table and from the drill-down", async () => {
    gateway.details.mockRejectedValue(redirectTo("/login"));
    const detail = await loadReport(request, actor, query({ detailGroup: "7" })).catch(
      (error: unknown) => error,
    );
    expect(detail).toBeInstanceOf(Response);
    expect((detail as Response).headers.get("Location")).toBe("/login");
    gateway.report.mockRejectedValue(redirectTo("/login?expired=1"));
    const table = await loadReport(request, actor, query()).catch((error: unknown) => error);
    expect((table as Response).headers.get("Location")).toBe("/login?expired=1");
  });

  it("turns a 403 into the /403 redirect, also from the drill-down", async () => {
    gateway.report.mockRejectedValue(new ManagementError(403, "Không có quyền."));
    const table = await loadReport(request, actor, query()).catch((error: unknown) => error);
    expect((table as Response).headers.get("Location")).toBe("/403");
    gateway.report.mockResolvedValue({ kpis, groups: [group], trend: [] });
    gateway.details.mockRejectedValue(new ManagementError(403, "Không có quyền."));
    const detail = await loadReport(request, actor, query({ detailGroup: "7" })).catch(
      (error: unknown) => error,
    );
    expect((detail as Response).headers.get("Location")).toBe("/403");
  });

  it("returns the API message on other report errors", async () => {
    gateway.report.mockRejectedValue(new ManagementError(503, "Mất kết nối.", {}, "NETWORK_ERROR"));
    expect((await loadReport(request, actor, query())).error).toBe("Mất kết nối.");
  });
});
