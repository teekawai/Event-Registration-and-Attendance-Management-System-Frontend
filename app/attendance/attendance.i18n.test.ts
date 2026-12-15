import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { newRequestState, runWithRequestState, type Tokens } from "../api/tokens.server";
import attendance from "../i18n/messages/attendance";
import { createMockAccount } from "../auth/mock-auth.server";
import { ManagementError, type Actor } from "../management/contracts";
import { events, seed, sessions } from "../management/mock.server";
import { registrationStatusLabels } from "../registration/contracts";
import { apiAttendance } from "./api.server";
import { mockAttendance } from "./mock.server";

const later = (minutes: number) => new Date(Date.now() + minutes * 60_000).toISOString();
const tokens: Tokens = {
  accessToken: "access",
  accessTokenExpiresAt: later(15),
  refreshToken: "refresh",
  refreshTokenExpiresAt: later(60),
};
const json = (body: unknown) =>
  new Response(JSON.stringify(body), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
const fetchMock = vi.fn<typeof fetch>();
const staff: Actor = { email: "staff1@example.com", fullName: "Staff", role: "Staff" };
const signedIn = <T>(work: () => Promise<T>) =>
  runWithRequestState(newRequestState(tokens, false, "/staff/sessions"), work);

beforeEach(() => {
  process.env.SEVENT_API_URL = "http://api.test/api";
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
});

describe("attendance gateway messages in English", () => {
  it("rejects a malformed keyword in English and keeps Vietnamese by default", async () => {
    const english = "Enter an 8-character registration code or a valid email.";
    await expect(
      signedIn(() => apiAttendance(staff, "en").checkIn(12, "abc")),
    ).rejects.toMatchObject({ status: 400, message: english, fields: { keyword: english } });
    await expect(signedIn(() => apiAttendance(staff).checkIn(12, "abc"))).rejects.toMatchObject({
      message: "Nhập mã đăng ký 8 ký tự hoặc email hợp lệ.",
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("explains a check-in without its time in English", async () => {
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
      signedIn(() => apiAttendance(staff, "en").checkIn(12, "K7QM2XPA")),
    ).rejects.toMatchObject({
      status: 502,
      message: "The server did not return the check-in time. Reload to check.",
    });
  });

  it("says the session is no longer accessible in English", async () => {
    fetchMock.mockImplementation(async (url) =>
      String(url).endsWith("/me/staff-sessions")
        ? json([])
        : json({
            sessionId: 99,
            capacity: 10,
            confirmed: 0,
            attended: 0,
            absent: 0,
            waitlisted: 0,
            cancelled: 0,
            attendanceRate: null,
          }),
    );
    const error: unknown = await signedIn(() => apiAttendance(staff, "en").session(99)).catch(
      (reason: unknown) => reason,
    );
    expect(error).toBeInstanceOf(ManagementError);
    expect(error).toMatchObject({
      status: 403,
      message: "You no longer have access to this session.",
    });
  });

  it("validates the keyword of the mock in the request language", async () => {
    seed();
    const mockStaff = {
      email: "i18n-staff@example.org",
      fullName: "Staff",
      role: "Staff",
    } as const;
    const account = createMockAccount(mockStaff, "mock1234");
    events[0].staff = account ? [account.id] : events[0].staff;
    const gateway = mockAttendance(mockStaff, Date.now, "en");
    await expect(gateway.checkIn(sessions[0].id, "abc")).rejects.toMatchObject({
      fields: { keyword: attendance.en.keywordError },
    });
  });
});

describe("attendance dictionary", () => {
  it("formats counts and translates the not-checked-in label", () => {
    expect(attendance.vi.markedAbsent(3)).toBe("Đã đánh dấu vắng 3 người.");
    expect(attendance.en.markedAbsent(1)).toBe("Marked 1 person as absent.");
    expect(attendance.en.markedAbsent(3)).toBe("Marked 3 people as absent.");
    expect(attendance.en.registrationCount(1)).toBe("1 registration");
    expect(attendance.vi.registrationCount(48)).toBe("48 lượt đăng ký");
    expect(attendance.en.notCheckedIn).toBe("Not checked in");
    expect(registrationStatusLabels.en.Attended).toBe("Attended");
  });
});
