import { beforeEach, describe, expect, it, vi } from "vitest";
import { ManagementError } from "../management/contracts";

const staff = {
  id: 1,
  email: "staff1@example.com",
  fullName: "S",
  role: "Staff",
  roles: ["Staff"],
};
const participant = {
  id: 2,
  email: "participant10@example.com",
  fullName: "P",
  role: "Participant",
  roles: ["Participant"],
};
const attendance = {
  list: vi.fn(),
  checkIn: vi.fn(),
  finalize: vi.fn(),
};
const sendFeedback = vi.fn();
const cancel = vi.fn();
vi.mock("../auth/session.server", () => ({
  requireRole: vi.fn(async (_request: Request, _url: URL, role: string) =>
    role === "Participant" ? participant : staff,
  ),
}));
vi.mock("../attendance/gateway.server", () => ({ attendanceGateway: () => attendance }));
vi.mock("../outcomes/gateway.server", () => ({ outcomesGateway: () => ({ sendFeedback }) }));
vi.mock("../registration/gateway.server", () => ({ registrationGateway: () => ({ cancel }) }));

const sessions = await import("./attendance-sessions");
const detail = await import("./attendance-detail");
const mine = await import("./my-registrations");

const network = () => new ManagementError(503, "Mất kết nối.", {}, "NETWORK_ERROR");
function args(path: string, fields?: Record<string, string>, params: object = {}) {
  const url = new URL("http://fe.test" + path);
  const request = new Request(url, fields && { method: "POST", body: new URLSearchParams(fields) });
  return { request, url, params, context: undefined } as never;
}
const payload = (result: unknown) =>
  result instanceof Response ? undefined : ((result as { data?: unknown }).data ?? result);
// `data()` wraps the body with the status; plain objects are returned as they are.
const body = (result: unknown) => payload(result) as Record<string, unknown>;
const thrown = (work: Promise<unknown>) =>
  work.then(
    () => undefined,
    (error: unknown) => error,
  );

beforeEach(() => {
  for (const mock of [...Object.values(attendance), sendFeedback, cancel]) mock.mockReset();
});

describe("attendance sessions loader", () => {
  it("returns the sessions", async () => {
    attendance.list.mockResolvedValueOnce({ hasAssignment: true, sessions: [] });
    const result = await sessions.loader(args("/staff/sessions"));
    expect(result).toMatchObject({ role: "Staff", hasAssignment: true });
  });

  it("sends 403 from the API to /403", async () => {
    attendance.list.mockRejectedValueOnce(new ManagementError(403, "Không có quyền."));
    const error = await thrown(sessions.loader(args("/staff/sessions")));
    expect(error).toBeInstanceOf(Response);
    expect((error as Response).headers.get("Location")).toBe("/403");
  });

  it.each([500, 503])("keeps the layout with a message for a %s", async (status) => {
    attendance.list.mockRejectedValueOnce(new ManagementError(status, "Máy chủ lỗi."));
    const error = (await thrown(sessions.loader(args("/staff/sessions")))) as {
      type: string;
      data: unknown;
      init: { status: number };
    };
    expect(error.init.status).toBe(status);
    expect(error.data).toEqual({ message: "Máy chủ lỗi." });
  });

  it("rethrows an unexpected error untouched", async () => {
    const boom = new Error("boom");
    attendance.list.mockRejectedValueOnce(boom);
    await expect(sessions.loader(args("/staff/sessions"))).rejects.toBe(boom);
  });
});

describe("attendance detail action", () => {
  const post = (fields: Record<string, string>) =>
    detail.action(args("/staff/sessions/12", fields, { sessionId: "12" }));

  it("marks a lost connection on check-in as uncertain", async () => {
    attendance.checkIn.mockRejectedValueOnce(network());
    const result = body(await post({ intent: "check-in", keyword: "K7QM2XPA" }));
    expect(result).toMatchObject({ ok: false, uncertain: true, code: "NETWORK_ERROR" });
  });

  it("marks a lost connection on finalize as uncertain", async () => {
    attendance.finalize.mockRejectedValueOnce(network());
    expect(body(await post({ intent: "finalize" }))).toMatchObject({ ok: false, uncertain: true });
  });

  it("does not mark a definite API refusal as uncertain", async () => {
    attendance.checkIn.mockRejectedValueOnce(
      new ManagementError(422, "Ngoài giờ.", {}, "CHECKIN_NOT_ALLOWED"),
    );
    const result = body(await post({ intent: "check-in", keyword: "K7QM2XPA" }));
    expect(result).toMatchObject({ ok: false, code: "CHECKIN_NOT_ALLOWED" });
    expect(result).not.toHaveProperty("uncertain");
  });
});

describe("my registrations feedback action", () => {
  const post = (fields: Record<string, string>) => mine.action(args("/me/registrations", fields));

  it("marks a lost connection while sending feedback as uncertain", async () => {
    sendFeedback.mockRejectedValueOnce(network());
    const result = body(await post({ intent: "feedback", id: "31", rating: "5", comment: "Hay" }));
    expect(result).toMatchObject({ ok: false, uncertain: true, status: 503 });
  });

  it("keeps the 409 of a duplicate feedback as a definite answer", async () => {
    sendFeedback.mockRejectedValueOnce(new ManagementError(409, "Đã đánh giá.", {}, "CONFLICT"));
    const result = body(await post({ intent: "feedback", id: "31", rating: "5" }));
    expect(result).toMatchObject({ status: 409, code: "CONFLICT" });
    expect(result).not.toHaveProperty("uncertain");
  });
});
