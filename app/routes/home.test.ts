import { beforeEach, describe, expect, it, vi } from "vitest";

const session = vi.hoisted(() => ({ currentSession: vi.fn(), rolesOf: vi.fn() }));
vi.mock("../auth/session.server", () => session);

const { loader } = await import("./home");

async function land() {
  const request = new Request("http://fe.test/");
  return (await loader({
    request,
    params: {},
    context: undefined,
  } as never)) as unknown as Response;
}

describe("home loader", () => {
  beforeEach(() => vi.resetAllMocks());

  it("sends guests to the public event list (FR-PA-02)", async () => {
    session.currentSession.mockResolvedValue({ user: null });
    const response = await land();
    expect(response.status).toBe(302);
    expect(response.headers.get("Location")).toBe("/events");
    expect(response.headers.get("Cache-Control")).toBe("no-store");
  });

  it("keeps an Admin in the admin area", async () => {
    session.currentSession.mockResolvedValue({ user: { id: "u1" } });
    session.rolesOf.mockReturnValue(["Admin"]);
    const response = await land();
    expect(response.status).toBe(302);
    expect(response.headers.get("Location")).toBe("/admin/events");
  });

  it("lands a personal Participant and Staff account on /events", async () => {
    session.currentSession.mockResolvedValue({ user: { id: "u2" } });
    session.rolesOf.mockReturnValue(["Participant", "Staff"]);
    const response = await land();
    expect(response.headers.get("Location")).toBe("/events");
  });
});
