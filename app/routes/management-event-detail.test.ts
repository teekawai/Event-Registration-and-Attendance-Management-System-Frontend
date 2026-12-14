import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ExecuteResult } from "../management/contracts";

const execute = vi.fn<(command: unknown) => Promise<ExecuteResult>>();
vi.mock("../auth/session.server", () => ({
  requireRole: vi.fn(async () => ({
    id: 2,
    email: "o1@example.com",
    fullName: "O1",
    role: "Organiser",
    roles: ["Organiser"],
  })),
}));
vi.mock("../management/gateway.server", () => ({ managementGateway: () => ({ execute }) }));

const { action } = await import("./management-event-detail");

function assign(fields: Record<string, string>) {
  const url = new URL("http://fe.test/organiser/events/5");
  const request = new Request(url, {
    method: "POST",
    body: new URLSearchParams({ intent: "assign", ...fields }),
  });
  return action({
    request,
    url,
    params: { eventId: "5" },
    context: undefined,
  } as never) as Promise<{ ok: boolean; message: string }>;
}

beforeEach(() => execute.mockReset());

describe("assign action", () => {
  it("assigns a Speaker without a password and shows the activation code once", async () => {
    execute.mockResolvedValueOnce({ id: 52, accountCreated: true, activationCode: "R3HD8WNZ" });
    const result = await assign({
      email: "minh.le@example.com",
      fullName: "Lê Minh",
      sessionId: "11",
    });
    expect(execute).toHaveBeenCalledWith(
      expect.objectContaining({
        kind: "assign",
        eventId: 5,
        sessionId: 11,
        input: expect.objectContaining({
          email: "minh.le@example.com",
          fullName: "Lê Minh",
          password: "",
        }),
      }),
    );
    expect(result.ok).toBe(true);
    expect(result.message).toContain("Mã kích hoạt: R3HD8WNZ.");
  });

  it("keeps the usual message when the account is already active", async () => {
    execute.mockResolvedValueOnce({ id: 21, accountCreated: false, activationCode: null });
    const result = await assign({ email: "staff2@example.com" });
    expect(result).toEqual({ ok: true, message: "Đã cập nhật sự kiện." });
  });
});
