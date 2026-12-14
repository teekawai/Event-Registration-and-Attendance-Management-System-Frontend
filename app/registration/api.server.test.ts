import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { newRequestState, runWithRequestState } from "../api/tokens.server";
import { ManagementError, type Actor } from "../management/contracts";
import { apiRegistration } from "./api.server";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": status < 400 ? "application/json" : "application/problem+json" },
  });
const paged = <T>(items: T[], page = 1, totalPages = 1) => ({
  items,
  page,
  pageSize: 100,
  totalCount: items.length,
  totalPages,
});
const later = (hours: number) => new Date(Date.now() + hours * 3_600_000).toISOString();

const tokens = {
  accessToken: "access",
  accessTokenExpiresAt: later(1),
  refreshToken: "refresh",
  refreshTokenExpiresAt: later(48),
};
// Every call runs inside a signed-in request so the tests prove when the token is left out.
const signedIn = <T>(work: () => Promise<T>) => runWithRequestState(newRequestState(tokens), work);

const fetchMock = vi.fn<typeof fetch>();
const called = (index = 0) => new URL(String(fetchMock.mock.calls[index][0]));
const authorization = (path: string) => {
  const call = fetchMock.mock.calls.find(([input]) => new URL(String(input)).pathname === path);
  return new Headers(call?.[1]?.headers).get("Authorization");
};
const participant: Actor = {
  email: "an@example.com",
  fullName: "An",
  role: "Participant",
  roles: ["Staff", "Participant"],
};

beforeEach(() => {
  process.env.SEVENT_API_URL = "http://api.test/api";
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
});

const myItem = (id: number, sessionId: number, status: string) => ({
  id,
  code: "K7M2QX9A",
  status,
  waitlistPosition: status === "Waitlisted" ? 2 : null,
  registeredAt: "2026-12-10T02:15:00+00:00",
  checkInAt: null,
  sessionId,
  sessionTitle: "Khai mạc",
  sessionStartAt: "2026-12-20T01:00:00+00:00",
  sessionEndAt: "2026-12-20T03:00:00+00:00",
  venueName: "Hội trường A",
  eventId: 5,
  eventName: "Workshop",
  eventStatus: "Published",
  canCancel: true,
  canFeedback: false,
});

describe("public events", () => {
  it("maps #16 without the token and only forwards accepted query keys", async () => {
    fetchMock.mockResolvedValueOnce(
      json({
        items: [
          {
            id: 5,
            name: "Workshop AI",
            status: "Published",
            categoryId: 2,
            categoryName: "Workshop",
            organiserId: 3,
            organiserName: "Trần Bình",
            organization: "CLB Công nghệ",
            startAt: "2026-12-20T01:00:00+00:00",
            endAt: "2026-12-20T09:00:00+00:00",
            registrationDeadline: "2026-12-19T01:00:00+00:00",
            sessionCount: 2,
            availableSeats: 37,
            createdAt: "2026-12-07T03:00:00+00:00",
          },
        ],
        page: 1,
        pageSize: 12,
        totalCount: 13,
        totalPages: 2,
      }),
    );
    const page = await signedIn(() =>
      apiRegistration(participant).listPublicEvents(
        new URLSearchParams({
          q: "a".repeat(250),
          sort: "-bogus",
          status: "Draft",
          categoryId: "1.5",
          from: "2026-12-01",
          to: "31/12/2026",
        }),
      ),
    );
    const url = called();
    expect(url.pathname).toBe("/api/events");
    expect(Object.fromEntries(url.searchParams)).toEqual({
      q: "a".repeat(200),
      from: "2026-12-01",
      pageSize: "12",
    });
    expect(authorization("/api/events")).toBeNull();
    expect(page).toMatchObject({ total: 13, page: 1, pageSize: 12 });
    expect(page.items[0]).toMatchObject({ organiserName: "CLB Công nghệ", seatsLeft: 37 });
  });

  it("builds the detail with closed reasons and the participant's own registration", async () => {
    const session = (id: number, startAt: string) => ({
      id,
      title: "Phiên " + id,
      startAt,
      endAt: later(50),
      venueId: 1,
      venueName: "Hội trường A",
      capacity: 100,
      confirmedCount: 100,
      waitlistCount: 3,
      availableSeats: 0,
      speakers: ["Lê Cường"],
    });
    fetchMock.mockImplementation(async (input) => {
      const url = new URL(String(input));
      if (url.pathname === "/api/events/5")
        return json({
          id: 5,
          name: "Workshop",
          description: null,
          status: "Published",
          categoryId: 2,
          categoryName: "Workshop",
          organiser: {
            id: 3,
            fullName: "Trần Bình",
            organization: null,
            email: "binh@example.com",
            phone: null,
          },
          startAt: later(48),
          endAt: later(56),
          registrationDeadline: later(24),
          createdAt: later(-48),
          updatedAt: later(-48),
          sessions: [session(12, later(49)), session(11, later(-1))],
        });
      return json(paged([myItem(1, 12, "Cancelled"), myItem(2, 12, "Waitlisted")]));
    });
    const detail = await signedIn(() => apiRegistration(participant).publicEvent(5));
    expect(authorization("/api/events/5")).toBeNull();
    expect(authorization("/api/me/registrations")).toBe("Bearer access");
    const mine = fetchMock.mock.calls
      .map(([input]) => new URL(String(input)))
      .find((url) => url.pathname === "/api/me/registrations")!;
    expect(mine.searchParams.get("eventId")).toBe("5");
    expect(detail.contact).toEqual({
      fullName: "Trần Bình",
      phone: undefined,
      email: "binh@example.com",
    });
    expect(detail.event).toMatchObject({ organiserName: "Trần Bình", description: "" });
    expect(detail.sessions.map((item) => item.id)).toEqual([11, 12]);
    expect(detail.sessions[0]).toMatchObject({
      registrationOpen: false,
      closedReason: "Phiên đã bắt đầu",
    });
    expect(detail.sessions[1]).toMatchObject({
      registrationOpen: true,
      seatsLeft: 0,
      waitlistCount: 3,
      speakers: [{ fullName: "Lê Cường" }],
      myRegistration: { id: 2, status: "Waitlisted", waitlistPosition: 2 },
    });
  });

  it("does not read registrations for guests", async () => {
    fetchMock.mockResolvedValueOnce(
      json({
        id: 5,
        name: "Workshop",
        description: "Mô tả",
        status: "RegistrationClosed",
        categoryName: "Workshop",
        organiser: { fullName: "Bình", organization: "CLB", email: "b@example.com", phone: "09" },
        startAt: later(48),
        endAt: later(56),
        registrationDeadline: later(-1),
        sessions: [],
      }),
    );
    const detail = await apiRegistration(null).publicEvent(5);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(detail.event.organiserName).toBe("CLB");
  });
});

describe("registering and my registrations", () => {
  it("returns the code and reads the session title from #39", async () => {
    fetchMock
      .mockResolvedValueOnce(
        json(
          {
            id: 345,
            code: "K7M2QX9A",
            sessionId: 12,
            status: "Waitlisted",
            waitlistPosition: 3,
            registeredAt: later(0),
          },
          201,
        ),
      )
      .mockResolvedValueOnce(json({ session: { title: "Khai mạc" } }));
    const result = await signedIn(() => apiRegistration(participant).register(12));
    expect(authorization("/api/sessions/12/registrations")).toBe("Bearer access");
    expect(called().pathname).toBe("/api/sessions/12/registrations");
    expect(fetchMock.mock.calls[0][1]?.method).toBe("POST");
    expect(result).toEqual({
      id: 345,
      code: "K7M2QX9A",
      status: "Waitlisted",
      waitlistPosition: 3,
      sessionTitle: "Khai mạc",
    });
  });

  it.each([
    [409, "ALREADY_REGISTERED", "Bạn đã đăng ký phiên này."],
    [409, "SCHEDULE_CONFLICT", 'Trùng giờ với phiên "Khai mạc" bạn đã đăng ký.'],
    [422, "REGISTRATION_CLOSED", "Sự kiện không mở đăng ký."],
  ])("keeps %i %s from the API", async (status, code, title) => {
    fetchMock.mockResolvedValueOnce(json({ status, code, title, errors: null }, status));
    const error = await apiRegistration(participant)
      .register(12)
      .catch((reason: unknown) => reason);
    expect(error).toBeInstanceOf(ManagementError);
    expect(error).toMatchObject({ status, code, message: title });
  });

  it("reads every page of #36 with the UI filters", async () => {
    fetchMock
      .mockResolvedValueOnce(json(paged([myItem(1, 12, "Confirmed")], 1, 2)))
      .mockResolvedValueOnce(json(paged([myItem(2, 13, "Waitlisted")], 2, 2)));
    const items = await apiRegistration(participant).myRegistrations(
      new URLSearchParams({ status: "Waitlisted", eventId: "5", sort: "-registeredAt", reg: "9" }),
    );
    expect(items.map((item) => item.id)).toEqual([1, 2]);
    expect(items[0].waitlistPosition).toBeUndefined();
    expect(Object.fromEntries(called(0).searchParams)).toEqual({
      sort: "-registeredAt",
      eventId: "5",
      status: "Waitlisted",
      page: "1",
      pageSize: "100",
    });
    expect(called(1).searchParams.get("page")).toBe("2");
  });

  it("keeps 422 INVALID_STATE when cancelling", async () => {
    fetchMock.mockResolvedValueOnce(
      json({ status: 422, code: "INVALID_STATE", title: "Phiên đã bắt đầu." }, 422),
    );
    await expect(apiRegistration(participant).cancel(345)).rejects.toMatchObject({
      status: 422,
      code: "INVALID_STATE",
    });
    expect(called().pathname).toBe("/api/registrations/345/cancel");
  });
});

describe("organiser views", () => {
  it("maps #39 history and names the system for automatic changes", async () => {
    fetchMock.mockResolvedValueOnce(
      json({
        id: 346,
        code: "P4TR8WZC",
        status: "Confirmed",
        source: "Web",
        waitlistPosition: null,
        registeredAt: "2026-12-10T02:20:00+00:00",
        checkInAt: null,
        participant: { id: 42, fullName: "Trần Bình", email: "binh@example.com", phone: null },
        session: {
          id: 12,
          title: "Khai mạc",
          startAt: "2026-12-20T01:00:00+00:00",
          endAt: "2026-12-20T03:00:00+00:00",
          venueName: "Hội trường A",
        },
        event: { id: 5, name: "Workshop", status: "Published" },
        history: [
          {
            fromStatus: "Waitlisted",
            toStatus: "Confirmed",
            changedAt: "2026-12-11T08:00:00+00:00",
            changedById: null,
            changedByName: null,
            note: "Tự động xác nhận từ danh sách chờ",
          },
          {
            fromStatus: null,
            toStatus: "Waitlisted",
            changedAt: "2026-12-10T02:20:00+00:00",
            changedById: 42,
            changedByName: "Trần Bình",
            note: null,
          },
        ],
      }),
    );
    const detail = await apiRegistration(participant).registration(346);
    expect(detail).toMatchObject({
      fullName: "Trần Bình",
      phone: undefined,
      source: "Web",
      event: { id: 5, name: "Workshop" },
    });
    expect(detail.history).toEqual([
      {
        from: "Waitlisted",
        to: "Confirmed",
        at: "2026-12-11T08:00:00+00:00",
        by: "Hệ thống",
        note: "Tự động xác nhận từ danh sách chờ",
      },
      { from: null, to: "Waitlisted", at: "2026-12-10T02:20:00+00:00", by: "Trần Bình", note: "" },
    ]);
  });

  it("sends only #38 query keys and maps the waitlist positions of #40", async () => {
    fetchMock
      .mockResolvedValueOnce(
        json({
          items: [
            {
              id: 1,
              code: "K7M2QX9A",
              participantId: 4,
              fullName: "An",
              email: "an@example.com",
              status: "Confirmed",
              waitlistPosition: null,
              source: "Web",
              registeredAt: later(-1),
              checkInAt: null,
            },
          ],
          page: 2,
          pageSize: 20,
          totalCount: 21,
          totalPages: 2,
        }),
      )
      .mockResolvedValueOnce(
        json([
          {
            position: 1,
            id: 9,
            code: "H8JK2MNP",
            participantId: 5,
            fullName: "Cường",
            email: "c@example.com",
            registeredAt: later(-2),
          },
        ]),
      );
    const gateway = apiRegistration({ email: "o@example.com", fullName: "O", role: "Organiser" });
    const page = await gateway.sessionRegistrations(
      12,
      new URLSearchParams({
        tab: "registrations",
        session: "12",
        q: "K7M2",
        status: "Bogus",
        sort: "fullName",
        page: "2",
        reg: "3",
      }),
    );
    expect(Object.fromEntries(called(0).searchParams)).toEqual({
      pageSize: "20",
      q: "K7M2",
      sort: "fullName",
      page: "2",
    });
    expect(page).toMatchObject({ total: 21, page: 2 });
    const waitlist = await gateway.waitlist(12);
    expect(called(1).pathname).toBe("/api/sessions/12/waitlist");
    expect(waitlist[0]).toMatchObject({
      status: "Waitlisted",
      waitlistPosition: 1,
      checkInAt: null,
    });
  });
});

describe("review cases", () => {
  const detail = (status: string, deadline: string) => ({
    id: 5,
    name: "Workshop",
    description: null,
    status,
    categoryName: "Workshop",
    organiser: { fullName: "Bình", organization: null, email: "b@example.com", phone: null },
    startAt: later(48),
    endAt: later(56),
    registrationDeadline: deadline,
    sessions: [
      {
        id: 12,
        title: "Khai mạc",
        startAt: later(49),
        endAt: later(50),
        venueName: "A",
        capacity: 10,
        waitlistCount: 0,
        availableSeats: 10,
        speakers: [],
      },
    ],
  });

  it.each(["abc", 0, -1, 1.5])(
    "answers 404 for the event id %s without calling the API",
    async (id) => {
      await expect(apiRegistration(participant).publicEvent(Number(id))).rejects.toMatchObject({
        status: 404,
      });
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  it.each([
    ["RegistrationClosed", later(24), "Sự kiện đã đóng đăng ký"],
    ["Published", later(-1), "Đã quá hạn đăng ký"],
  ])("closes registration when the event is %s", async (status, deadline, reason) => {
    fetchMock.mockResolvedValueOnce(json(detail(status, deadline)));
    const result = await apiRegistration(null).publicEvent(5);
    expect(result.sessions[0]).toMatchObject({ registrationOpen: false, closedReason: reason });
  });

  it("sorts the categories of #7 and calls it without the token", async () => {
    fetchMock.mockResolvedValueOnce(
      json([
        { id: 2, name: "Workshop", description: null, eventCount: 3 },
        { id: 1, name: "Hội thảo", description: "x", eventCount: 1 },
      ]),
    );
    const categories = await signedIn(() => apiRegistration(participant).publicCategories());
    expect(categories).toEqual([
      { id: 1, name: "Hội thảo" },
      { id: 2, name: "Workshop" },
    ]);
    expect(authorization("/api/categories")).toBeNull();
  });

  it("stops on an empty #36 result", async () => {
    fetchMock.mockResolvedValueOnce(json({ ...paged([]), totalCount: 0, totalPages: 0 }));
    await expect(
      signedIn(() => apiRegistration(participant).myRegistrations(new URLSearchParams())),
    ).resolves.toEqual([]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(authorization("/api/me/registrations")).toBe("Bearer access");
  });

  it("never reads more than 50 pages of #36", async () => {
    fetchMock.mockImplementation(async () => json(paged([myItem(1, 12, "Confirmed")], 1, 999)));
    const items = await signedIn(() =>
      apiRegistration(participant).myRegistrations(new URLSearchParams()),
    );
    expect(fetchMock).toHaveBeenCalledTimes(50);
    expect(items).toHaveLength(50);
  });

  const registered = () =>
    json(
      { id: 345, code: "K7M2QX9A", sessionId: 12, status: "Confirmed", waitlistPosition: null },
      201,
    );

  it("keeps the registration when #39 fails with an API error", async () => {
    fetchMock
      .mockResolvedValueOnce(registered())
      .mockResolvedValueOnce(
        json({ status: 403, code: "FORBIDDEN", title: "Không có quyền" }, 403),
      );
    await expect(signedIn(() => apiRegistration(participant).register(12))).resolves.toMatchObject({
      id: 345,
      sessionTitle: "",
    });
  });

  it("rethrows the sign-in redirect when the session expires while reading #39", async () => {
    const unauthorized = () =>
      json({ status: 401, code: "UNAUTHORIZED", title: "Phiên đã hết hạn" }, 401);
    fetchMock
      .mockResolvedValueOnce(registered())
      .mockResolvedValueOnce(unauthorized())
      .mockResolvedValueOnce(unauthorized());
    const error = await signedIn(() => apiRegistration(participant).register(12)).catch(
      (reason: unknown) => reason,
    );
    expect(called(2).pathname).toBe("/api/auth/refresh");
    expect(error).toBeInstanceOf(Response);
    expect((error as Response).headers.get("Location")).toMatch(/^\/login\?/);
  });
});
