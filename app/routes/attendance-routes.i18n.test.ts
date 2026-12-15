import { beforeEach, describe, expect, it, vi } from "vitest";
import { ManagementError } from "../management/contracts";

const finalize = vi.fn<() => Promise<{ markedAbsent: number }>>();
const checkIn = vi.fn();
vi.mock("../auth/session.server", () => ({
  requireRole: vi.fn(async () => ({
    id: 3,
    email: "staff1@example.com",
    fullName: "Staff",
    role: "Staff",
    roles: ["Staff"],
  })),
}));
vi.mock("../attendance/gateway.server", () => ({
  attendanceGateway: () => ({ finalize, checkIn }),
}));

const detail = await import("./attendance-detail");
const sessions = await import("./attendance-sessions");

const post = (fields: Record<string, string>, cookie?: string) => {
  const url = new URL("http://fe.test/staff/sessions/12");
  const request = new Request(url, {
    method: "POST",
    body: new URLSearchParams(fields),
    headers: cookie ? { Cookie: cookie } : {},
  });
  return { request, url, params: { sessionId: "12" }, context: undefined } as never;
};

beforeEach(() => {
  finalize.mockReset();
  checkIn.mockReset();
});

describe("attendance action messages", () => {
  it.each([
    [undefined, "Đã đánh dấu vắng 2 người."],
    ["sevent_lang=en", "Marked 2 people as absent."],
  ])("reports the finalised session (cookie %s)", async (cookie, message) => {
    finalize.mockResolvedValueOnce({ markedAbsent: 2 });
    expect(await detail.action(post({ intent: "finalize" }, cookie))).toEqual({
      ok: true,
      intent: "finalize",
      message,
    });
  });

  it.each([
    [undefined, "Không còn lượt cần đánh dấu vắng."],
    ["sevent_lang=en", "No registrations left to mark as absent."],
  ])("reports nothing to finalise (cookie %s)", async (cookie, message) => {
    finalize.mockResolvedValueOnce({ markedAbsent: 0 });
    expect(await detail.action(post({ intent: "finalize" }, cookie))).toMatchObject({ message });
  });

  it("rejects an unknown intent in English", async () => {
    const result = (await detail.action(post({ intent: "nope" }, "sevent_lang=en"))) as {
      data: { message: string };
    };
    expect(result.data.message).toBe("Invalid action.");
  });

  it("asks to refresh after a lost connection in English", async () => {
    checkIn.mockRejectedValueOnce(new ManagementError(503, "x", {}, "NETWORK_ERROR"));
    const result = (await detail.action(
      post({ intent: "check-in", keyword: "K7QM2XPA" }, "sevent_lang=en"),
    )) as unknown as { data: { uncertain: boolean; message: string } };
    expect(result.data.uncertain).toBe(true);
    expect(result.data.message).toBe(
      "The result could not be confirmed. Refresh the data before sending again.",
    );
  });
});

describe("attendance page titles", () => {
  const args = (lang: string, loaderData?: unknown) =>
    ({ matches: [{ id: "root", loaderData: { lang } }], loaderData }) as never;

  it("follows the language of the root loader", () => {
    expect(sessions.meta(args("en", { role: "Staff" }))).toEqual([
      { title: "Check-in sessions | SEvent" },
    ]);
    expect(sessions.meta(args("en", { role: "Speaker" }))).toEqual([
      { title: "My sessions | SEvent" },
    ]);
    expect(sessions.meta(args("vi", { role: "Staff" }))).toEqual([
      { title: "Phiên điểm danh | SEvent" },
    ]);
    expect(detail.meta(args("en"))).toEqual([{ title: "Check-in | SEvent" }]);
    expect(detail.meta(args("vi"))).toEqual([{ title: "Điểm danh | SEvent" }]);
  });
});
