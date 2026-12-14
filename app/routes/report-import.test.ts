import { beforeEach, describe, expect, it, vi } from "vitest";
import { ManagementError } from "../management/contracts";

const importRegistrations = vi.fn();
vi.mock("../reports/route.server", () => ({
  reportActor: vi.fn(async () => ({ role: "Organiser", email: "o@example.com", fullName: "O" })),
}));
vi.mock("../reports/gateway.server", () => ({
  reportingGateway: () => ({ importRegistrations }),
}));

const { action } = await import("./report-import");

function submit() {
  const body = new FormData();
  body.set("file", new File(["<registrations/>"], "import.xml", { type: "text/xml" }));
  const request = new Request("http://fe.test/report-import/5", { method: "POST", body });
  return action({
    request,
    params: { eventId: "5" },
    context: undefined,
  } as never) as Promise<unknown>;
}

beforeEach(() => {
  importRegistrations.mockReset();
});

describe("report-import action", () => {
  it("locks the form as uncertain when the connection is lost during the import", async () => {
    importRegistrations.mockRejectedValue(
      new ManagementError(503, "Chưa kết nối được máy chủ.", {}, "NETWORK_ERROR"),
    );
    expect(await submit()).toEqual({
      uncertain: true,
      message: expect.stringContaining("Chưa xác định được kết quả nhập."),
    });
  });

  it("keeps other API errors with their status and code", async () => {
    importRegistrations.mockRejectedValue(
      new ManagementError(403, "Không có quyền.", {}, "FORBIDDEN"),
    );
    expect(await submit()).toMatchObject({
      init: { status: 403 },
      data: { message: "Không có quyền.", code: "FORBIDDEN" },
    });
  });

  it("returns line errors as 400 XML_INVALID and the result as is on success", async () => {
    importRegistrations.mockResolvedValueOnce({
      stage: "Business",
      errors: [{ line: 3, column: 1, field: "email", message: "x" }],
    });
    expect(await submit()).toMatchObject({
      init: { status: 400 },
      data: { code: "XML_INVALID", stage: "Business" },
    });
    const ok = { imported: 1, createdAccounts: 1, activationCodes: [] };
    importRegistrations.mockResolvedValueOnce(ok);
    expect(await submit()).toEqual(ok);
  });
});
