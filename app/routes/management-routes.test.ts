import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ExecuteResult } from "../management/contracts";

const execute = vi.fn<(command: unknown) => Promise<ExecuteResult>>();
vi.mock("../auth/session.server", () => ({
  requireRole: vi.fn(async () => ({
    id: 1,
    email: "admin@example.com",
    fullName: "Admin",
    role: "Admin",
    roles: ["Admin"],
  })),
}));
vi.mock("../management/gateway.server", () => ({ managementGateway: () => ({ execute }) }));

const detail = await import("./management-event-detail");
const catalogue = await import("./management-catalogue");
const users = await import("./management-users");

const post = (path: string, fields: Record<string, string>, cookie?: string) => {
  const url = new URL("http://fe.test" + path);
  const request = new Request(url, {
    method: "POST",
    body: new URLSearchParams(fields),
    headers: cookie ? { Cookie: cookie } : {},
  });
  return { request, url, params: { eventId: "5" }, context: undefined } as never;
};

beforeEach(() => execute.mockReset());

describe("management action messages", () => {
  it.each([
    [undefined, "Đã cập nhật sự kiện."],
    ["sevent_lang=en", "Event updated."],
  ])("confirms an event update (cookie %s)", async (cookie, message) => {
    execute.mockResolvedValueOnce({});
    const result = await detail.action(
      post("/admin/events/5", { intent: "unassign", id: "21" }, cookie),
    );
    expect(result).toEqual({ ok: true, message });
  });

  it("shows the activation code of a new Speaker in English with the code untouched", async () => {
    execute.mockResolvedValueOnce({ id: 52, accountCreated: true, activationCode: "R3HD8WNZ" });
    const result = (await detail.action(
      post(
        "/admin/events/5",
        { intent: "assign", email: "minh.le@example.com", fullName: "Lê Minh", sessionId: "11" },
        "sevent_lang=en",
      ),
    )) as { ok: boolean; message: string };
    expect(result.message).toContain(
      "Created an inactive account and assigned minh.le@example.com.",
    );
    expect(result.message).toContain("Activation code: R3HD8WNZ.");
    expect(result.message).toContain(
      "Sign up page and enter exactly the email minh.le@example.com",
    );
    expect(result.message).not.toMatch(/[ạảãăắằẳẵặấầẩẫậđ]/);
  });

  it("rejects an unknown intent in the request language", async () => {
    const english = await (
      (await detail
        .action(post("/admin/events/5", { intent: "nope" }, "sevent_lang=en"))
        .catch((response: Response) => response)) as Response
    ).text();
    const vietnamese = await (
      (await detail
        .action(post("/admin/events/5", { intent: "nope" }))
        .catch((response: Response) => response)) as Response
    ).text();
    expect(english).toBe("Invalid action.");
    expect(vietnamese).toBe("Thao tác không hợp lệ.");
  });

  it("confirms catalogue changes and organiser creation in English", async () => {
    execute.mockResolvedValue({});
    const saved = await catalogue.action(
      post("/admin/categories", { intent: "save", name: "Hội thảo" }, "sevent_lang=en"),
    );
    const deleted = await catalogue.action(
      post("/admin/venues", { intent: "delete", id: "2" }, "sevent_lang=en"),
    );
    const created = await users.action(
      post("/admin/users", { intent: "createOrganiser", email: "a@example.com" }, "sevent_lang=en"),
    );
    expect(saved).toEqual({ ok: true, message: "Changes saved." });
    expect(deleted).toEqual({ ok: true, message: "Record deleted." });
    expect(created).toEqual({ ok: true, message: "Organiser account created." });
  });

  it("keeps the Vietnamese catalogue and user messages by default", async () => {
    execute.mockResolvedValue({});
    expect(
      await catalogue.action(post("/admin/categories", { intent: "save", name: "A" })),
    ).toEqual({
      ok: true,
      message: "Đã lưu thay đổi.",
    });
    expect(await users.action(post("/admin/users", { intent: "createOrganiser" }))).toEqual({
      ok: true,
      message: "Đã tạo tài khoản Organiser.",
    });
  });
});

describe("management page titles", () => {
  const matches = (lang: string) => [{ id: "root", loaderData: { lang } }];

  it("follows the language of the root loader", () => {
    const args = (lang: string, loaderData?: unknown) =>
      ({ matches: matches(lang), loaderData }) as never;
    expect(catalogue.meta(args("en", { kind: "venue" }))).toEqual([{ title: "Venues | SEvent" }]);
    expect(catalogue.meta(args("vi", { kind: "venue" }))).toEqual([{ title: "Địa điểm | SEvent" }]);
    expect(catalogue.meta(args("en", { kind: "category" }))).toEqual([
      { title: "Event categories | SEvent" },
    ]);
    expect(users.meta(args("en"))).toEqual([{ title: "Users | SEvent" }]);
    expect(detail.meta(args("en"))).toEqual([{ title: "Event details | SEvent" }]);
    expect(detail.meta(args("vi"))).toEqual([{ title: "Chi tiết sự kiện | SEvent" }]);
  });
});
