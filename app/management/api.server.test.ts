import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { apiManagement, listQuery, maxEventPages, paging } from "./api.server";
import { ManagementError, type Actor } from "./contracts";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
const problem = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify({ status, ...body }), {
    status,
    headers: { "Content-Type": "application/problem+json" },
  });

const admin: Actor = {
  id: 1,
  email: "admin@example.com",
  fullName: "Quản trị viên",
  role: "Admin",
  roles: ["Admin"],
};
const organiser: Actor = {
  id: 2,
  email: "o1@example.com",
  fullName: "Lê Hoàng Minh",
  role: "Organiser",
  roles: ["Organiser"],
};

const fetchMock = vi.fn<typeof fetch>();
const calls = () =>
  fetchMock.mock.calls.map(([url, init]) => ({
    url: new URL(String(url)),
    method: init?.method,
    body: init?.body ? JSON.parse(String(init.body)) : undefined,
  }));

const listItem = (id: number, organiserId: number) => ({
  id,
  name: "Sự kiện " + id,
  status: "Published",
  categoryId: 1,
  categoryName: "Hội thảo",
  organiserId,
  organiserName: "Lê Hoàng Minh",
  organization: organiserId === 2 ? "CLB Công nghệ" : null,
  startAt: "2026-12-20T01:00:00+00:00",
  endAt: "2026-12-20T09:00:00+00:00",
  registrationDeadline: "2026-12-19T01:00:00+00:00",
  sessionCount: 1,
  availableSeats: 3,
  createdAt: "2026-12-07T03:00:00+00:00",
});
const paged = (items: unknown[], page = 1, totalPages = 1, totalCount = items.length) => ({
  items,
  page,
  pageSize: 100,
  totalCount,
  totalPages,
});
const detail = (organiserId: number, status = "Draft") => ({
  id: 5,
  name: "Workshop AI",
  description: null,
  status,
  categoryId: 2,
  categoryName: "Workshop",
  organiser: {
    id: organiserId,
    fullName: "Trần Thị Bình",
    organization: "CLB Công nghệ",
    email: "b@example.com",
    phone: null,
  },
  startAt: "2026-12-20T01:00:00+00:00",
  endAt: "2026-12-20T09:00:00+00:00",
  registrationDeadline: "2026-12-19T01:00:00+00:00",
  createdAt: "2026-12-07T03:00:00+00:00",
  updatedAt: "2026-12-08T02:00:00+00:00",
  sessions: [
    {
      id: 11,
      title: "AI cho người mới",
      startAt: "2026-12-20T01:00:00+00:00",
      endAt: "2026-12-20T03:00:00+00:00",
      venueId: 1,
      venueName: "Hội trường A",
      capacity: 100,
      confirmedCount: 98,
      waitlistCount: 4,
      availableSeats: 2,
      speakers: ["Lê Minh"],
    },
  ],
});
const person = {
  userId: 52,
  email: "minh.le@example.com",
  fullName: "Lê Minh",
  phone: null,
  organization: "FPT Software",
  isActivated: false,
};

beforeEach(() => {
  process.env.SEVENT_API_URL = "http://api.test/api";
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
});

describe("listEvents", () => {
  it("passes Admin filters to #16 and maps the page", async () => {
    fetchMock.mockResolvedValueOnce(
      json({ ...paged([listItem(7, 2)]), pageSize: 10, totalCount: 23, totalPages: 3 }),
    );
    const page = await apiManagement(admin).listEvents(
      new URLSearchParams("q=ai&status=Draft&organiserId=2&sort=-createdAt&page=2&ignored=1"),
    );
    const [call] = calls();
    expect(call.url.pathname).toBe("/api/events");
    expect(Object.fromEntries(call.url.searchParams)).toEqual({
      q: "ai",
      status: "Draft",
      organiserId: "2",
      sort: "-createdAt",
      page: "2",
      pageSize: "10",
    });
    expect(page).toMatchObject({ total: 23, page: 1, pageSize: 10 });
    expect(page.items[0]).toMatchObject({ id: 7, organiserName: "CLB Công nghệ", description: "" });
  });

  it("keeps only the Organiser's own events across API pages", async () => {
    fetchMock
      .mockResolvedValueOnce(json(paged([listItem(1, 2), listItem(2, 3)], 1, 2, 4)))
      .mockResolvedValueOnce(json(paged([listItem(3, 2), listItem(4, 2)], 2, 2, 4)));
    const page = await apiManagement(organiser).listEvents(
      new URLSearchParams("pageSize=2&page=2&status=Published"),
    );
    expect(calls().map((call) => call.url.searchParams.get("page"))).toEqual(["1", "2"]);
    expect(calls()[0].url.searchParams.get("status")).toBe("Published");
    expect(calls()[0].url.searchParams.has("organiserId")).toBe(false);
    expect(page).toEqual(expect.objectContaining({ total: 3, page: 2, pageSize: 2 }));
    expect(page.items.map((item) => item.id)).toEqual([4]);
  });
});

describe("Organiser event pages", () => {
  it("reads the remaining pages in parallel after the first one", async () => {
    let inFlight = 0;
    let peak = 0;
    fetchMock.mockImplementation(async (url) => {
      const page = Number(new URL(String(url)).searchParams.get("page"));
      inFlight++;
      peak = Math.max(peak, inFlight);
      await new Promise((resolve) => setTimeout(resolve, 5));
      inFlight--;
      return json(paged([listItem(page, 2)], page, 4, 4));
    });
    const result = await apiManagement(organiser).listEvents(new URLSearchParams());
    expect(calls().map((call) => call.url.searchParams.get("pageSize"))).toEqual(
      Array(4).fill("100"),
    );
    expect(peak).toBe(3);
    expect(result.items.map((item) => item.id)).toEqual([1, 2, 3, 4]);
  });

  it("returns an empty page when #16 has no page at all", async () => {
    fetchMock.mockResolvedValueOnce(json(paged([], 1, 0, 0)));
    const result = await apiManagement(organiser).listEvents(new URLSearchParams("page=3"));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(result).toEqual({ items: [], total: 0, page: 3, pageSize: 10 });
  });

  it("fails clearly instead of returning a partial list above the page limit", async () => {
    fetchMock.mockResolvedValueOnce(json(paged([listItem(1, 2)], 1, maxEventPages + 1, 2100)));
    await expect(apiManagement(organiser).listEvents(new URLSearchParams())).rejects.toMatchObject({
      status: 422,
      code: "TOO_MANY_RESULTS",
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe("query normalisation", () => {
  it("keeps page and pageSize as integers within 1–100", () => {
    expect(paging(new URLSearchParams("page=0&pageSize=500"))).toEqual({ page: 1, pageSize: 100 });
    expect(paging(new URLSearchParams("page=2.5&pageSize=abc"))).toEqual({ page: 1, pageSize: 10 });
    expect(paging(new URLSearchParams("page=4&pageSize=25"))).toEqual({ page: 4, pageSize: 25 });
  });

  it("drops sort fields the endpoint does not allow", () => {
    const venues = ["name", "capacity", "createdAt"];
    expect(listQuery(new URLSearchParams("sort=address"), [], venues).has("sort")).toBe(false);
    expect(listQuery(new URLSearchParams("sort=-capacity,name"), [], venues).get("sort")).toBe(
      "-capacity,name",
    );
    expect(listQuery(new URLSearchParams("sort=name,address"), [], venues).has("sort")).toBe(false);
  });

  it("does not send an unsupported venue sort to #11", async () => {
    fetchMock.mockResolvedValueOnce(json(paged([])));
    await apiManagement(admin).listVenues(new URLSearchParams("sort=address"));
    expect(calls()[0].url.searchParams.has("sort")).toBe(false);
  });
});

describe("lists", () => {
  it("renames the venue capacity filter", async () => {
    fetchMock.mockResolvedValueOnce(
      json(paged([{ id: 1, name: "Hội trường A", address: "1 Đại Cồ Việt", capacity: 300 }])),
    );
    const page = await apiManagement(admin).listVenues(
      new URLSearchParams("capacityMin=100&sort=-capacity"),
    );
    expect(Object.fromEntries(calls()[0].url.searchParams)).toEqual({
      minCapacity: "100",
      sort: "-capacity",
      page: "1",
      pageSize: "10",
    });
    expect(page.items[0].capacity).toBe(300);
  });

  it("maps every role and the activation flag of users", async () => {
    fetchMock.mockResolvedValueOnce(
      json(
        paged([
          {
            id: 21,
            email: "hung@example.com",
            fullName: "Trần Hùng",
            roles: ["Staff", "Participant"],
            phone: null,
            organization: null,
            isActivated: false,
            createdAt: "2026-12-08T03:15:00Z",
          },
        ]),
      ),
    );
    const page = await apiManagement(admin).listUsers(new URLSearchParams("role=Staff&q=hung"));
    expect(Object.fromEntries(calls()[0].url.searchParams)).toEqual({
      role: "Staff",
      q: "hung",
      page: "1",
      pageSize: "10",
    });
    expect(page.items[0]).toMatchObject({
      roles: ["Staff", "Participant"],
      role: "Participant",
      isActivated: false,
    });
  });

  it("only offers the Organiser itself without calling the Admin-only #6", async () => {
    expect(await apiManagement(organiser).organiserOptions()).toEqual([
      expect.objectContaining({ id: 2, role: "Organiser" }),
    ]);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("eventDetail", () => {
  it("combines #17, #22, #27 and #30 and derives the next statuses", async () => {
    fetchMock.mockImplementation(async (url) => {
      const path = new URL(String(url)).pathname;
      if (path === "/api/events/5") return json(detail(2));
      if (path.endsWith("/status-history"))
        return json([
          {
            id: 4,
            fromStatus: null,
            toStatus: "Draft",
            changedById: 1,
            changedByName: "Quản trị viên",
            changedAt: "2026-12-07T03:00:00+00:00",
            note: null,
          },
        ]);
      if (path.endsWith("/staff")) return json([{ ...person, userId: 21, fullName: "Trần Hùng" }]);
      if (path === "/api/sessions/11/speakers") return json([person]);
      return json({}, 404);
    });
    const result = await apiManagement(organiser).eventDetail(5);
    expect(result.transitions).toEqual(["Published", "Cancelled"]);
    expect(result.sessions[0]).toMatchObject({
      confirmed: 98,
      attended: 0,
      waitlisted: 4,
      speakers: [{ id: 52, fullName: "Lê Minh" }],
    });
    expect(result.staff[0]).toMatchObject({ id: 21, role: "Staff" });
    expect(result.history[0]).toEqual({
      from: null,
      to: "Draft",
      at: "2026-12-07T03:00:00+00:00",
      by: "Quản trị viên",
      note: "",
    });
    expect(result.event).toMatchObject({
      organiserId: 2,
      organiserName: "CLB Công nghệ",
      description: "",
    });
  });

  it("rejects another Organiser's public event in the management area", async () => {
    fetchMock.mockResolvedValueOnce(json(detail(3, "Published")));
    await expect(apiManagement(organiser).eventDetail(5)).rejects.toMatchObject({ status: 403 });
  });

  it.each([
    [403, "FORBIDDEN"],
    [404, "NOT_FOUND"],
  ])("passes a %i from #17 through without further calls", async (status, code) => {
    fetchMock.mockResolvedValueOnce(
      problem(status, { code, title: "Không có quyền.", errors: null }),
    );
    await expect(apiManagement(admin).eventDetail(5)).rejects.toMatchObject({ status, code });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("has no transition after Completed", async () => {
    fetchMock.mockImplementation(async (url) =>
      new URL(String(url)).pathname === "/api/events/5" ? json(detail(2, "Completed")) : json([]),
    );
    expect((await apiManagement(admin).eventDetail(5)).transitions).toEqual([]);
  });
});

describe("execute", () => {
  it("assigns a Speaker without a password and returns the activation code", async () => {
    fetchMock.mockResolvedValueOnce(
      json({ ...person, accountCreated: true, activationCode: "R3HD8WNZ" }, 201),
    );
    const result = await apiManagement(organiser).execute({
      kind: "assign",
      eventId: 5,
      sessionId: 11,
      input: {
        email: "minh.le@example.com",
        fullName: "Lê Minh",
        password: "ignored1",
        organization: "FPT Software",
        phone: "",
      },
    });
    expect(calls()[0]).toMatchObject({
      method: "POST",
      body: {
        email: "minh.le@example.com",
        fullName: "Lê Minh",
        phone: null,
        organization: "FPT Software",
      },
    });
    expect(calls()[0].url.pathname).toBe("/api/sessions/11/speakers");
    expect(result).toEqual({
      id: 52,
      accountCreated: true,
      activationCode: "R3HD8WNZ",
      isActivated: false,
    });
  });

  it("sends organiserId only for Admin and empty dates as null", async () => {
    fetchMock.mockImplementation(async () => json(detail(2)));
    const input = {
      name: "B1 Test",
      description: "",
      categoryId: 2,
      organiserId: 3,
      startAt: "",
      endAt: "2026-12-20T09:00:00.000Z",
      registrationDeadline: "2026-12-19T01:00:00.000Z",
    };
    await apiManagement(admin).execute({ kind: "saveEvent", input });
    await apiManagement(organiser).execute({ kind: "saveEvent", id: 5, input });
    const [create, update] = calls();
    expect(create).toMatchObject({
      method: "POST",
      body: { organiserId: 3, startAt: null, description: null },
    });
    expect(update.method).toBe("PUT");
    expect(update.url.pathname).toBe("/api/events/5");
    expect(update.body).not.toHaveProperty("organiserId");
  });

  it("sends the transition as toStatus and note", async () => {
    fetchMock.mockResolvedValueOnce(json(detail(2, "Cancelled")));
    await apiManagement(organiser).execute({
      kind: "transition",
      id: 5,
      status: "Cancelled",
      note: "Đổi lịch",
    });
    expect(calls()[0]).toMatchObject({
      method: "POST",
      body: { toStatus: "Cancelled", note: "Đổi lịch" },
    });
  });

  it("deletes with 204 and unassigns Staff by user id", async () => {
    fetchMock.mockImplementation(async () => new Response(null, { status: 204 }));
    await apiManagement(admin).execute({ kind: "unassign", eventId: 5, id: 21 });
    await apiManagement(admin).execute({ kind: "deleteVenue", id: 4 });
    expect(calls().map((call) => `${call.method} ${call.url.pathname}`)).toEqual([
      "DELETE /api/events/5/staff/21",
      "DELETE /api/venues/4",
    ]);
  });

  it("maps 409, 422 and 400 problems to ManagementError with field messages", async () => {
    fetchMock
      .mockResolvedValueOnce(
        problem(409, {
          code: "CONFLICT",
          title: "Tên loại sự kiện đã tồn tại.",
          errors: { name: ["Tên loại sự kiện đã tồn tại."] },
        }),
      )
      .mockResolvedValueOnce(
        problem(422, {
          code: "INVALID_STATE",
          title: "Sự kiện cần ít nhất 1 phiên trước khi công bố.",
          errors: null,
        }),
      )
      .mockResolvedValueOnce(
        problem(400, {
          code: "VALIDATION_FAILED",
          title: "Dữ liệu không hợp lệ.",
          errors: { capacity: ["Sức chứa phải ≥ 1."] },
        }),
      );
    const gateway = apiManagement(admin);
    const conflict = await gateway
      .execute({ kind: "saveCategory", input: { name: "Workshop", description: "" } })
      .catch((error) => error);
    expect(conflict).toBeInstanceOf(ManagementError);
    expect(conflict).toMatchObject({
      status: 409,
      code: "CONFLICT",
      fields: { name: "Tên loại sự kiện đã tồn tại." },
    });
    await expect(
      gateway.execute({ kind: "transition", id: 5, status: "Published", note: "" }),
    ).rejects.toMatchObject({
      status: 422,
      code: "INVALID_STATE",
      message: "Sự kiện cần ít nhất 1 phiên trước khi công bố.",
    });
    await expect(
      gateway.execute({
        kind: "saveVenue",
        id: 1,
        input: { name: "A", address: "B", capacity: 0 },
      }),
    ).rejects.toMatchObject({ status: 400, fields: { capacity: "Sức chứa phải ≥ 1." } });
  });
});
