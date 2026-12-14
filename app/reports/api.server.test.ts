import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { newRequestState, runWithRequestState } from "../api/tokens.server";
import { apiReporting } from "./api.server";
import type { ReportFilter } from "./contracts";

const admin = { role: "Admin", email: "admin@example.com", fullName: "Quản trị viên" } as const;
const filter: ReportFilter = { from: "2026-11-01", to: "2026-11-30", groupBy: "category" };
const json = (body: unknown, status = 200, type = "application/json") =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": type } });
const fetchMock = vi.fn<typeof fetch>();
const calledUrl = (index = 0) => new URL(String(fetchMock.mock.calls[index][0]));
const xmlFile = (size = 10) => new File(["x".repeat(size)], "import.xml");

beforeEach(() => {
  process.env.SEVENT_API_URL = "http://api.test/api";
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
});

// Sample of FR-AD-08 "Mẫu JSON" (report-spec.md mục 7).
const row = {
  groupId: 1,
  groupName: "Hội thảo",
  confirmed: 0,
  waitlisted: 1,
  cancelled: 1,
  attended: 3,
  absent: 1,
  capacity: 4,
  totalRegistrations: 5,
  attendanceRate: 0.75,
  cancellationRate: 0.1667,
  fillRate: 1,
  averageRating: 4.33,
  certificatesIssued: 3,
};
const kpis = {
  totalRegistrations: 5,
  attendanceRate: 0.75,
  cancellationRate: 0.1667,
  fillRate: 1,
  waitlisted: 1,
  averageRating: 4.33,
  absent: 1,
  certificatesIssued: 3,
};

describe("apiReporting", () => {
  it("maps #53 summary and #54 trend with the same filter", async () => {
    fetchMock.mockImplementation(async (input) =>
      String(input).includes("/summary")
        ? json({ kpis, rows: [row] })
        : json([{ date: "2026-10-20", count: 2 }]),
    );
    const report = await apiReporting(admin).report({ ...filter, categoryId: 1 });
    expect(report.kpis).toEqual(kpis);
    expect(report.groups).toEqual([
      expect.objectContaining({ id: 1, label: "Hội thảo", total: 5, Attended: 3, capacity: 4 }),
    ]);
    expect(report).not.toHaveProperty("totals");
    expect(report.trend).toEqual([{ day: "2026-10-20", total: 2 }]);
    for (const index of [0, 1])
      expect(Object.fromEntries(calledUrl(index).searchParams)).toEqual({
        from: "2026-11-01",
        to: "2026-11-30",
        groupBy: "category",
        categoryId: "1",
      });
  });

  it("drills into #55 with groupId, status and page, and omits status for the total cell", async () => {
    fetchMock.mockImplementation(async () =>
      json({
        items: [
          {
            id: 3,
            code: "AAAAAAA3",
            status: "Absent",
            registeredAt: "2026-11-01T17:30:00+00:00",
            sessionId: 1,
            sessionTitle: "AI cơ bản",
            eventId: 1,
            eventName: "Hội thảo AI",
            participantName: "Người tham gia 3",
            participantEmail: "p3@example.com",
          },
        ],
        page: 2,
        pageSize: 10,
        totalCount: 11,
        totalPages: 2,
      }),
    );
    const gateway = apiReporting(admin);
    const detail = await gateway.details(filter, 1, "Absent", new URLSearchParams({ page: "2" }));
    expect(detail.page).toEqual({
      items: [
        {
          id: 3,
          code: "AAAAAAA3",
          fullName: "Người tham gia 3",
          registeredAt: "2026-11-01T17:30:00+00:00",
          status: "Absent",
        },
      ],
      total: 11,
      page: 2,
      pageSize: 10,
    });
    expect(calledUrl().pathname).toBe("/api/reports/details");
    expect(calledUrl().searchParams.get("groupId")).toBe("1");
    expect(calledUrl().searchParams.get("status")).toBe("Absent");
    expect(calledUrl().searchParams.get("page")).toBe("2");
    await gateway.details(filter, 1, "total", new URLSearchParams());
    expect(calledUrl(1).searchParams.has("status")).toBe(false);
    await expect(
      gateway.details(filter, 1, "Unknown", new URLSearchParams()),
    ).rejects.toMatchObject({
      status: 400,
    });
  });

  it("returns #56 export bytes with the API content type and file name", async () => {
    const bytes = new Uint8Array([0xef, 0xbb, 0xbf, 0x4e]);
    fetchMock.mockResolvedValue(
      new Response(bytes, {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": "attachment; filename=sevent-report-2026-11-01-2026-11-30.csv",
        },
      }),
    );
    const file = await apiReporting(admin).exportReport(filter, "csv");
    expect(file).toEqual({
      body: bytes,
      type: "text/csv; charset=utf-8",
      name: "sevent-report-2026-11-01-2026-11-30.csv",
    });
    expect(calledUrl().searchParams.get("format")).toBe("csv");
  });

  it("maps 400 XML_INVALID to the stage and every line error", async () => {
    fetchMock.mockResolvedValue(
      json(
        {
          status: 400,
          code: "XML_INVALID",
          title: "File XML không đúng định dạng, không có dòng nào được nhập.",
          stage: "Business",
          errors: { "rows[1].email": ["Dòng 3: Email không hợp lệ."] },
          xmlErrors: [
            { line: 3, column: 45, row: 1, field: "email", message: "Email không hợp lệ." },
            { line: 0, column: 0, row: 0, field: null, message: "Sự kiện không mở nhập." },
          ],
        },
        400,
        "application/problem+json",
      ),
    );
    const result = await apiReporting(admin).importRegistrations(5, xmlFile());
    expect(result).toEqual({
      stage: "Business",
      errors: [
        { line: 3, column: 45, row: 1, field: "email", message: "Email không hợp lệ." },
        { line: 0, column: 0, row: 0, field: "file", message: "Sự kiện không mở nhập." },
      ],
    });
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toBe("http://api.test/api/events/5/registrations/import");
    expect(init?.method).toBe("POST");
    expect((init?.body as FormData).get("file")).toBeInstanceOf(File);
  });

  it("returns imported counts with the one-time activation codes", async () => {
    fetchMock.mockResolvedValue(
      json({
        imported: 25,
        createdAccounts: 1,
        activationCodes: [{ email: "lan.pham@example.com", activationCode: "K7QM2XPA" }],
      }),
    );
    expect(await apiReporting(admin).importRegistrations(5, xmlFile())).toEqual({
      imported: 25,
      createdAccounts: 1,
      activationCodes: [{ email: "lan.pham@example.com", activationCode: "K7QM2XPA" }],
    });
  });

  it("rejects missing or oversized files as a whole-file Schema error without calling the API", async () => {
    const gateway = apiReporting(admin);
    for (const file of [null, xmlFile(0), xmlFile(2 * 1024 * 1024 + 1)])
      expect(await gateway.importRegistrations(5, file)).toMatchObject({
        stage: "Schema",
        errors: [{ line: 0, field: "file" }],
      });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("keeps other API errors such as 403 for the route to show", async () => {
    fetchMock.mockResolvedValue(
      json(
        { status: 403, code: "FORBIDDEN", title: "Không có quyền." },
        403,
        "application/problem+json",
      ),
    );
    await expect(apiReporting(admin).importRegistrations(5, xmlFile())).rejects.toMatchObject({
      status: 403,
      code: "FORBIDDEN",
    });
  });

  it("gives #51 a long timeout because the API hashes every new activation code", async () => {
    const timeout = vi.spyOn(AbortSignal, "timeout");
    fetchMock.mockImplementation(async () =>
      json({ imported: 1, createdAccounts: 0, activationCodes: [] }),
    );
    await apiReporting(admin).importRegistrations(5, xmlFile());
    await apiReporting(admin).exportRegistrations(5);
    expect(timeout.mock.calls.map(([ms]) => ms)).toEqual([120_000, 10_000]);
    timeout.mockRestore();
  });

  it("falls back to `errors` when XML_INVALID has no xmlErrors", async () => {
    fetchMock.mockResolvedValue(
      json(
        {
          status: 400,
          code: "XML_INVALID",
          title: "File XML không đúng định dạng, không có dòng nào được nhập.",
          errors: { file: ["Tệp vượt quá 2 MB."] },
        },
        400,
        "application/problem+json",
      ),
    );
    expect(await apiReporting(admin).importRegistrations(5, xmlFile())).toEqual({
      stage: "Schema",
      errors: [{ line: 0, column: 0, field: "file", message: "Tệp vượt quá 2 MB." }],
    });
  });

  it("maps VALIDATION_FAILED on the file field to a whole-file Schema error", async () => {
    fetchMock.mockResolvedValue(
      json(
        {
          status: 400,
          code: "VALIDATION_FAILED",
          title: "Dữ liệu không hợp lệ.",
          errors: { file: ["Thiếu tệp."] },
        },
        400,
        "application/problem+json",
      ),
    );
    expect(await apiReporting(admin).importRegistrations(5, xmlFile())).toMatchObject({
      stage: "Schema",
      errors: [{ line: 0, field: "file", message: "Thiếu tệp." }],
    });
  });

  it("lets other VALIDATION_FAILED errors and lost connections reach the route", async () => {
    fetchMock.mockResolvedValueOnce(
      json(
        {
          status: 400,
          code: "VALIDATION_FAILED",
          title: "Dữ liệu không hợp lệ.",
          errors: { other: ["x"] },
        },
        400,
        "application/problem+json",
      ),
    );
    await expect(apiReporting(admin).importRegistrations(5, xmlFile())).rejects.toMatchObject({
      status: 400,
      code: "VALIDATION_FAILED",
    });
    fetchMock.mockRejectedValueOnce(new TypeError("fetch failed"));
    await expect(apiReporting(admin).importRegistrations(5, xmlFile())).rejects.toMatchObject({
      status: 503,
      code: "NETWORK_ERROR",
    });
  });

  it("propagates the sign-in redirect of an expired session out of the import", async () => {
    const past = new Date(Date.now() - 60_000).toISOString();
    const state = newRequestState(
      {
        accessToken: "a",
        accessTokenExpiresAt: past,
        refreshToken: "r",
        refreshTokenExpiresAt: past,
      },
      false,
      "/organiser/events/5",
    );
    const thrown = await runWithRequestState(state, () =>
      apiReporting(admin).importRegistrations(5, xmlFile()),
    ).catch((error: unknown) => error);
    expect(thrown).toBeInstanceOf(Response);
    expect((thrown as Response).headers.get("Location")).toContain("/login?");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
