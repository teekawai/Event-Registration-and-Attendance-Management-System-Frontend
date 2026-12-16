import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { newRequestState, runWithRequestState, type Tokens } from "../api/tokens.server";
import type { ManagementError } from "../management/contracts";
import type { ReportingGateway } from "./contracts";
import { reportFormats } from "./format";

const session = vi.fn();
const gateway = {
  report: vi.fn<ReportingGateway["report"]>(),
  details: vi.fn<ReportingGateway["details"]>(),
};
// Same shape as route.server.test.ts: the Vietnamese constant is a stand-in the route must not rewrite.
vi.mock("../auth/session.server", () => ({
  currentSession: (request: Request) => session(request),
  rolesOf: (user: { roles?: string[]; role: string }) => user.roles ?? [user.role],
  sessionUnverifiedMessage: "Chưa xác nhận được phiên.",
}));
vi.mock("./gateway.server", () => ({ reportingGateway: () => gateway }));

const { loadReport, reportActor } = await import("./route.server");
const { parseReportFilter } = await import("./report.server");
const { parseRegistrations } = await import("./xml-schema.server");
const { apiReporting } = await import("./api.server");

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
const english = (url = "http://fe.test/admin/dashboard") =>
  new Request(url, { headers: { Cookie: "sevent_lang=en" } });
const query = (extra: Record<string, string> = {}) =>
  new URLSearchParams({ from: "2026-11-01", to: "2026-11-30", ...extra });

beforeEach(() => {
  session.mockReset();
  gateway.report.mockReset().mockResolvedValue({ kpis, groups: [group], trend: [] });
  gateway.details.mockReset();
});

describe("parseReportFilter messages", () => {
  const reversed = new URLSearchParams({ from: "2026-12-05", to: "2026-12-01" });

  it("explains an invalid date range in English and keeps Vietnamese by default", () => {
    const thrown = (lang?: "en") => {
      try {
        parseReportFilter(reversed, undefined, undefined, lang);
      } catch (error) {
        return error as ManagementError;
      }
      throw new Error("expected an error");
    };
    expect(thrown("en")).toMatchObject({
      status: 400,
      message: "Invalid date range. The start date must be on or before the end date.",
      fields: { from: "Check the date range." },
    });
    expect(thrown()).toMatchObject({
      message: "Khoảng ngày không hợp lệ. Ngày bắt đầu phải trước hoặc bằng ngày kết thúc.",
      fields: { from: "Kiểm tra lại khoảng ngày." },
    });
  });

  it("translates the grouping and id filter errors", () => {
    expect(() => parseReportFilter(query({ groupBy: "x" }), undefined, 0, "en")).toThrow(
      "Invalid grouping.",
    );
    expect(() => parseReportFilter(query({ categoryId: "0" }), undefined, 0, "en")).toThrow(
      "Invalid filter.",
    );
    expect(() => parseReportFilter(query({ categoryId: "0" }))).toThrow("Bộ lọc không hợp lệ.");
  });
});

describe("XML structure messages", () => {
  const rows = (body: string) => `<registrations>${body}</registrations>`;

  it("reports FE-side XML problems in English and keeps the element names", () => {
    const { errors } = parseRegistrations(
      rows("<registration><email>a@b.c</email><eventId>x</eventId><nope>1</nope></registration>"),
      "en",
    );
    const messages = errors.map((item) => [item.field, item.message]);
    expect(messages).toContainEqual(["eventId", "A positive integer is required."]);
    expect(messages).toContainEqual(["nope", "The field is not part of the schema."]);
    expect(messages).toContainEqual(["fullName", "A required field is missing."]);
  });

  it("keeps the Vietnamese wording by default", () => {
    const { errors } = parseRegistrations(
      rows("<registration><eventId>x</eventId></registration>"),
    );
    expect(errors.map((item) => item.message)).toContain("Cần số nguyên dương.");
  });

  it.each([
    ["<!DOCTYPE a><registrations/>", "The XML file must not contain a DTD or external entities."],
    ["<registrations", "The XML syntax is invalid."],
    ["<other/>", "The root element must be registrations."],
    ["", "The XML syntax is invalid."],
    [
      "<registrations><registration><email>a</email><email>b</email></registration></registrations>",
      "The field appears more than once.",
    ],
  ])("explains %j in English", (text, message) => {
    expect(parseRegistrations(text, "en").errors.map((item) => item.message)).toContain(message);
  });
});

describe("reportActor and loadReport messages", () => {
  it("keeps the Vietnamese offline text and uses the dictionary for English", async () => {
    session.mockResolvedValue({ user: null, expired: false, unverified: true });
    const thrown = (request: Request) => reportActor(request).catch((error: unknown) => error);
    expect(await thrown(english())).toMatchObject({
      init: { status: 503 },
      data: {
        message:
          "Could not reach the server, so your login session is not confirmed yet. Please try again later.",
      },
    });
    expect(await thrown(new Request("http://fe.test/"))).toMatchObject({
      data: { message: "Chưa xác nhận được phiên." },
    });
  });

  it("answers guests and other roles with English text", async () => {
    session.mockResolvedValue({ user: null, expired: false, unverified: false });
    const guest = await reportActor(english()).catch((error: Response) => error);
    expect(await (guest as Response).text()).toBe("Sign-in required.");
    session.mockResolvedValue({
      user: { ...actor, role: "Staff", roles: ["Staff"] },
      expired: false,
      unverified: false,
    });
    const staff = await reportActor(english()).catch((error: Response) => error);
    expect(await (staff as Response).text()).toBe("You do not have permission.");
  });

  it("translates the drill-down and report errors", async () => {
    const changed = await loadReport(english(), actor, query({ detailGroup: "99" }));
    expect(changed.detailError).toBe("The group has changed. Reload the table and try again.");
    gateway.details.mockRejectedValue(new Error("boom"));
    expect((await loadReport(english(), actor, query({ detailGroup: "7" }))).detailError).toBe(
      "Could not load the details. Reload the table and try again.",
    );
    gateway.report.mockRejectedValue(new Error("boom"));
    expect((await loadReport(english(), actor, query())).error).toBe("Could not load the report.");
  });

  it("returns the English range message from the parser", async () => {
    const result = await loadReport(
      english(),
      actor,
      query({ from: "2026-12-05", to: "2026-12-01" }),
    );
    expect(result.error).toBe(
      "Invalid date range. The start date must be on or before the end date.",
    );
  });
});

describe("apiReporting messages", () => {
  const later = (minutes: number) => new Date(Date.now() + minutes * 60_000).toISOString();
  const tokens: Tokens = {
    accessToken: "access",
    accessTokenExpiresAt: later(15),
    refreshToken: "refresh",
    refreshTokenExpiresAt: later(60),
  };
  const signedIn = <T>(work: () => Promise<T>) =>
    runWithRequestState(newRequestState(tokens, false, "/admin/dashboard"), work);
  const fetchMock = vi.fn<typeof fetch>();
  beforeEach(() => {
    process.env.SEVENT_API_URL = "http://api.test/api";
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => {
    fetchMock.mockReset();
    vi.unstubAllGlobals();
  });

  it("rejects a bad drill-down status in English without calling the API", async () => {
    const filter = parseReportFilter(query());
    await expect(
      signedIn(() => apiReporting(actor, "en").details(filter, 1, "Nope", new URLSearchParams())),
    ).rejects.toMatchObject({ status: 400, message: "Invalid status." });
    await expect(
      signedIn(() => apiReporting(actor).details(filter, 1, "Nope", new URLSearchParams())),
    ).rejects.toMatchObject({ message: "Trạng thái không hợp lệ." });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("explains a missing import file in English", async () => {
    const result = await signedIn(() => apiReporting(actor, "en").importRegistrations(5, null));
    expect(result).toEqual({
      stage: "Schema",
      errors: [
        { line: 0, column: 0, field: "file", message: "Choose an XML file from 1 byte to 2 MB." },
      ],
    });
  });
});

describe("reportFormats", () => {
  it("formats numbers by language and reuses the instances", () => {
    expect(reportFormats("vi").number.format(12345.5)).toBe("12.345,5");
    expect(reportFormats("en").number.format(12345.5)).toBe("12,345.5");
    expect(reportFormats("vi").percent.format(0.1234)).toBe("12,34%");
    expect(reportFormats("en").percent.format(0.1234)).toBe("12.34%");
    expect(reportFormats("en")).toBe(reportFormats("en"));
  });
});
