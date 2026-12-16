import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { apiRegistration } from "./api.server";
import { registrationStatusLabels, registrationStatuses } from "./contracts";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": status < 400 ? "application/json" : "application/problem+json" },
  });
const later = (hours: number) => new Date(Date.now() + hours * 3_600_000).toISOString();
const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  process.env.SEVENT_API_URL = "http://api.test/api";
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
});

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

describe("registration messages in English", () => {
  it.each([
    ["RegistrationClosed", later(24), "Registration for this event is closed"],
    ["Completed", later(24), "This event has ended"],
    ["Published", later(-1), "The registration deadline has passed"],
  ])("explains why a %s event cannot be registered", async (status, deadline, reason) => {
    fetchMock.mockResolvedValueOnce(json(detail(status, deadline)));
    const result = await apiRegistration(null, "en").publicEvent(5);
    expect(result.sessions[0]).toMatchObject({ registrationOpen: false, closedReason: reason });
  });

  it("keeps the Vietnamese reason by default", async () => {
    fetchMock.mockResolvedValueOnce(json(detail("RegistrationClosed", later(24))));
    const result = await apiRegistration(null).publicEvent(5);
    expect(result.sessions[0].closedReason).toBe("Sự kiện đã đóng đăng ký");
  });

  it("reports a missing event in English", async () => {
    await expect(apiRegistration(null, "en").publicEvent(0)).rejects.toMatchObject({
      status: 404,
      message: "Event not found",
    });
  });

  it("names the system actor in the history", async () => {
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
            note: null,
          },
        ],
      }),
    );
    const result = await apiRegistration(null, "en").registration(346);
    expect(result.history[0].by).toBe("System");
  });
});

describe("registration status labels", () => {
  it("keeps the Vietnamese map and adds the English one", () => {
    expect(registrationStatusLabels.vi).toBe(registrationStatuses);
    expect(registrationStatusLabels.en).toEqual({
      Confirmed: "Confirmed",
      Waitlisted: "Waitlisted",
      Cancelled: "Cancelled",
      Attended: "Attended",
      Absent: "Absent",
    });
    expect(Object.keys(registrationStatusLabels.en)).toEqual(Object.keys(registrationStatuses));
  });
});
