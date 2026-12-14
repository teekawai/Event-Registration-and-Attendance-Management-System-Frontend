import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { newRequestState, runWithRequestState, type Tokens } from "../api/tokens.server";
import { ManagementError, type Actor } from "../management/contracts";
import { apiAttendance } from "./api.server";

const later = (minutes: number) => new Date(Date.now() + minutes * 60_000).toISOString();
const tokens: Tokens = {
  accessToken: "access",
  accessTokenExpiresAt: later(15),
  refreshToken: "refresh",
  refreshTokenExpiresAt: later(60),
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": status < 400 ? "application/json" : "application/problem+json" },
  });
const problem = (status: number, code: string, title: string, errors: unknown = null) =>
  json({ status, code, title, errors }, status);

const staff: Actor = { email: "staff1@example.com", fullName: "Staff", role: "Staff" };
const speaker: Actor = { email: "speaker1@example.com", fullName: "Speaker", role: "Speaker" };
const fetchMock = vi.fn<typeof fetch>();
const signedIn = <T>(work: () => Promise<T>) =>
  runWithRequestState(newRequestState(tokens, false, "/staff/sessions"), work);
const call = (index = 0) => {
  const [url, init] = fetchMock.mock.calls[index];
  return { url: String(url), init: init ?? {}, body: JSON.parse(String(init?.body ?? "null")) };
};

// Shape of #34 (SpeakerSessionDto): no capacity and no confirmed/attended/absent.
const speakerSession = {
  sessionId: 12,
  sessionTitle: "AI trong giáo dục",
  startAt: "2026-12-20T02:00:00Z",
  endAt: "2026-12-20T03:30:00Z",
  eventId: 5,
  eventName: "Hội thảo AI 2026",
  eventStatus: "Published",
  venueId: 3,
  venueName: "Hội trường A",
  registrationCount: 48,
};
const staffSession = {
  sessionId: 12,
  sessionTitle: "AI trong giáo dục",
  startAt: "2026-12-20T01:00:00Z",
  endAt: "2026-12-20T03:00:00Z",
  eventId: 5,
  eventName: "Hội thảo AI 2026",
  eventStatus: "Published",
  venueId: 3,
  venueName: "Hội trường A",
  capacity: 120,
  confirmed: 7,
  attended: 90,
  absent: 0,
};

beforeEach(() => {
  process.env.SEVENT_API_URL = "http://api.test/api";
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
});

describe("apiAttendance", () => {
  it("lists Staff sessions from #33 with the card counts", async () => {
    fetchMock.mockResolvedValueOnce(json([staffSession]));
    const list = await signedIn(() => apiAttendance(staff).list());
    expect(call().url).toBe("http://api.test/api/me/staff-sessions");
    expect(call().init.headers).toBeInstanceOf(Headers);
    expect((call().init.headers as Headers).get("Authorization")).toBe("Bearer access");
    expect(list).toEqual({
      hasAssignment: true,
      sessions: [
        expect.objectContaining({
          id: 12,
          title: "AI trong giáo dục",
          eventName: "Hội thảo AI 2026",
          summary: { attended: 90, absent: 0, confirmed: 7 },
          registrationCount: 97,
        }),
      ],
    });
  });

  it("lists Speaker sessions from #34 without counts and reports no assignment for []", async () => {
    fetchMock.mockResolvedValueOnce(json([speakerSession]));
    const list = await signedIn(() => apiAttendance(speaker).list());
    expect(call().url).toBe("http://api.test/api/me/speaker-sessions");
    expect(list.sessions[0]).toMatchObject({
      id: 12,
      venueName: "Hội trường A",
      summary: null,
      registrationCount: 48,
    });

    fetchMock.mockResolvedValueOnce(json([]));
    expect(await signedIn(() => apiAttendance(speaker).list())).toEqual({
      hasAssignment: false,
      sessions: [],
    });
  });

  it("converts the 0–1 attendance rate of #43 to a percentage", async () => {
    fetchMock.mockResolvedValueOnce(
      json({
        sessionId: 12,
        capacity: 120,
        confirmed: 0,
        attended: 90,
        absent: 7,
        waitlisted: 2,
        cancelled: 3,
        attendanceRate: 0.9278,
      }),
    );
    const summary = await signedIn(() => apiAttendance(staff).summary(12));
    expect(summary.attendanceRate).toBe(92.78);
    expect(summary).toMatchObject({ attended: 90, absent: 7, waitlisted: 2, cancelled: 3 });
  });

  it("resolves session metadata from the assigned list, otherwise surfaces the #43 error", async () => {
    fetchMock.mockResolvedValueOnce(json([staffSession]));
    await expect(signedIn(() => apiAttendance(staff).session(12))).resolves.toMatchObject({
      id: 12,
      venueName: "Hội trường A",
    });

    fetchMock
      .mockResolvedValueOnce(json([staffSession]))
      .mockResolvedValueOnce(problem(403, "FORBIDDEN", "Không có quyền."));
    const error = await signedIn(() => apiAttendance(staff).session(99)).catch((e: unknown) => e);
    expect(error).toMatchObject({ status: 403 });
    expect(call(2).url).toBe("http://api.test/api/sessions/99/attendance/summary");
  });

  it("does not call #43 when the session is in the assigned list", async () => {
    fetchMock.mockResolvedValueOnce(json([speakerSession]));
    await expect(signedIn(() => apiAttendance(speaker).session(12))).resolves.toMatchObject({
      id: 12,
      title: "AI trong giáo dục",
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(call().url).toBe("http://api.test/api/me/speaker-sessions");
  });

  it("keeps a 404 from #43 for a session that does not exist", async () => {
    fetchMock
      .mockResolvedValueOnce(json([staffSession]))
      .mockResolvedValueOnce(problem(404, "NOT_FOUND", "Không tìm thấy phiên."));
    await expect(signedIn(() => apiAttendance(staff).session(404))).rejects.toMatchObject({
      status: 404,
    });
    expect(call(1).url).toBe("http://api.test/api/sessions/404/attendance/summary");
  });

  it("answers 403 when #43 still lets the session through but it is not assigned", async () => {
    fetchMock.mockResolvedValueOnce(json([])).mockResolvedValueOnce(
      json({
        sessionId: 7,
        capacity: 10,
        confirmed: 0,
        attended: 0,
        absent: 0,
        waitlisted: 0,
        cancelled: 0,
        attendanceRate: null,
      }),
    );
    await expect(signedIn(() => apiAttendance(staff).session(7))).rejects.toMatchObject({
      status: 403,
    });
  });

  it("passes only the list parameters of #38 and maps the page", async () => {
    fetchMock.mockResolvedValueOnce(
      json({
        items: [
          {
            id: 345,
            code: "K7M2QX9A",
            participantId: 41,
            fullName: "Nguyễn Văn An",
            email: "an@example.com",
            status: "Confirmed",
            waitlistPosition: null,
            source: "Web",
            registeredAt: "2026-12-10T02:15:00+00:00",
            checkInAt: null,
          },
        ],
        page: 1,
        pageSize: 20,
        totalCount: 1,
        totalPages: 1,
      }),
    );
    const page = await signedIn(() =>
      apiAttendance(staff).people(12, new URLSearchParams("q=K7M2&status=&tab=x&page=1")),
    );
    expect(call().url).toBe(
      "http://api.test/api/sessions/12/registrations?pageSize=20&q=K7M2&page=1",
    );
    expect(page).toEqual({
      total: 1,
      page: 1,
      pageSize: 20,
      items: [expect.objectContaining({ code: "K7M2QX9A", waitlistPosition: undefined })],
    });
  });

  it("checks in and reports an earlier check-in", async () => {
    const result = {
      registrationId: 301,
      code: "K7QM2XPA",
      participantName: "Nguyễn Văn An",
      participantEmail: "an@example.com",
      status: "Attended",
      checkInAt: "2026-12-20T00:42:10Z",
    };
    fetchMock
      .mockResolvedValueOnce(json({ ...result, alreadyCheckedIn: false }))
      .mockResolvedValueOnce(json({ ...result, alreadyCheckedIn: true }));
    const gateway = apiAttendance(staff);
    await expect(signedIn(() => gateway.checkIn(12, " K7QM2XPA "))).resolves.toEqual({
      fullName: "Nguyễn Văn An",
      checkInAt: "2026-12-20T00:42:10Z",
      alreadyAttended: false,
    });
    expect(call().init.method).toBe("POST");
    expect(call().body).toEqual({ keyword: "K7QM2XPA" });
    await expect(signedIn(() => gateway.checkIn(12, "K7QM2XPA"))).resolves.toMatchObject({
      alreadyAttended: true,
    });
  });

  it("answers 502 when the API confirms a check-in without its time", async () => {
    fetchMock.mockResolvedValueOnce(
      json({
        registrationId: 301,
        code: "K7QM2XPA",
        participantName: "Nguyễn Văn An",
        participantEmail: "an@example.com",
        status: "Attended",
        checkInAt: null,
        alreadyCheckedIn: false,
      }),
    );
    await expect(
      signedIn(() => apiAttendance(staff).checkIn(12, "K7QM2XPA")),
    ).rejects.toMatchObject({ status: 502 });
  });

  it("marks a lost connection on check-in as NETWORK_ERROR", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("fetch failed"));
    await expect(
      signedIn(() => apiAttendance(staff).checkIn(12, "K7QM2XPA")),
    ).rejects.toMatchObject({ status: 503, code: "NETWORK_ERROR" });
  });

  it("sends the note for an absence correction and keeps the field error (BR-30)", async () => {
    fetchMock.mockResolvedValueOnce(
      problem(400, "VALIDATION_FAILED", "Dữ liệu không hợp lệ.", { note: ["Nhập ghi chú."] }),
    );
    const error = await signedIn(() => apiAttendance(staff).checkIn(12, "K7QM2XPA", " ")).catch(
      (e: unknown) => e,
    );
    expect(call().body).toEqual({ keyword: "K7QM2XPA", note: "" });
    expect(error).toBeInstanceOf(ManagementError);
    expect(error).toMatchObject({ status: 400, fields: { note: "Nhập ghi chú." } });
  });

  it("keeps CHECKIN_NOT_ALLOWED and rejects a malformed keyword before calling the API", async () => {
    fetchMock.mockResolvedValueOnce(problem(422, "CHECKIN_NOT_ALLOWED", "Ngoài giờ check-in."));
    await expect(
      signedIn(() => apiAttendance(staff).checkIn(12, "K7QM2XPA")),
    ).rejects.toMatchObject({
      status: 422,
      code: "CHECKIN_NOT_ALLOWED",
      message: "Ngoài giờ check-in.",
    });
    await expect(signedIn(() => apiAttendance(staff).checkIn(12, "abc"))).rejects.toMatchObject({
      status: 400,
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("finalizes with #42", async () => {
    fetchMock.mockResolvedValueOnce(json({ markedAbsent: 7 }));
    await expect(signedIn(() => apiAttendance(staff).finalize(12))).resolves.toEqual({
      markedAbsent: 7,
    });
    expect(call().url).toBe("http://api.test/api/sessions/12/attendance/finalize");
    expect(call().init.method).toBe("POST");
  });
});
