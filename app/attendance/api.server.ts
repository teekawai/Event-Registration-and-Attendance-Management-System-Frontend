import { api } from "../api/client.server";
import { defaultLang, type Lang } from "../i18n/lang";
import attendance from "../i18n/messages/attendance";
import { ManagementError, type Actor, type Status } from "../management/contracts";
import { apiRegistration } from "../registration/api.server";
import type { RegistrationStatus } from "../registration/contracts";
import {
  validKeyword,
  type AttendanceGateway,
  type AttendanceSession,
  type AttendanceSummary,
} from "./contracts";

// #33 GET /me/staff-sessions (FR-ST-01).
type StaffSessionDto = {
  sessionId: number;
  sessionTitle: string;
  startAt: string;
  endAt: string;
  eventId: number;
  eventName: string;
  eventStatus: Status;
  venueId: number;
  venueName: string;
  capacity: number;
  confirmed: number;
  attended: number;
  absent: number;
};
// #34 GET /me/speaker-sessions (FR-SP-01).
type SpeakerSessionDto = Omit<StaffSessionDto, "capacity" | "confirmed" | "attended" | "absent"> & {
  registrationCount: number;
};
// #43 GET /sessions/{id}/attendance/summary (FR-ST-05).
type SummaryDto = {
  sessionId: number;
  capacity: number;
  confirmed: number;
  attended: number;
  absent: number;
  waitlisted: number;
  cancelled: number;
  attendanceRate: number | null;
};
// #41 POST /sessions/{id}/attendance/check-in (FR-ST-03).
type CheckInDto = {
  registrationId: number;
  code: string;
  participantName: string;
  participantEmail: string;
  status: RegistrationStatus;
  checkInAt: string | null;
  alreadyCheckedIn: boolean;
};

function sessionView(item: SpeakerSessionDto | StaffSessionDto): AttendanceSession {
  return {
    id: item.sessionId,
    title: item.sessionTitle,
    eventName: item.eventName,
    eventStatus: item.eventStatus,
    venueName: item.venueName,
    startAt: item.startAt,
    endAt: item.endAt,
  };
}

// The API returns the rate as 0–1 (FR-ST-05); the screens show a percentage.
const percent = (rate: number | null) => (rate === null ? null : Math.round(rate * 10_000) / 100);

export function apiAttendance(actor: Actor, lang: Lang = defaultLang): AttendanceGateway {
  const t = attendance[lang];
  const staff = actor.role === "Staff";

  const assigned = () =>
    staff
      ? api<StaffSessionDto[]>("/me/staff-sessions")
      : api<SpeakerSessionDto[]>("/me/speaker-sessions");

  async function summary(sessionId: number): Promise<AttendanceSummary> {
    const dto = await api<SummaryDto>(`/sessions/${sessionId}/attendance/summary`);
    return {
      capacity: dto.capacity,
      attended: dto.attended,
      absent: dto.absent,
      confirmed: dto.confirmed,
      waitlisted: dto.waitlisted,
      cancelled: dto.cancelled,
      attendanceRate: percent(dto.attendanceRate),
    };
  }

  return {
    async list() {
      // The API already orders the sessions (FR-ST-01, FR-SP-01).
      const items = await assigned();
      return {
        // #33/#34 return [] when nothing is assigned; an assignment without sessions looks the same.
        hasAssignment: items.length > 0,
        sessions: items.map((item) =>
          "registrationCount" in item
            ? { ...sessionView(item), summary: null, registrationCount: item.registrationCount }
            : {
                ...sessionView(item),
                // FR-ST-01: #33 carries the counts for the attended / absent / not checked-in card.
                summary: {
                  attended: item.attended,
                  absent: item.absent,
                  confirmed: item.confirmed,
                },
                registrationCount: item.confirmed + item.attended + item.absent,
              },
        ),
      };
    },
    async session(sessionId) {
      const found = (await assigned()).find((item) => item.sessionId === sessionId);
      if (found) return sessionView(found);
      // Not assigned or missing: #43 answers 403 or 404 for this session.
      await summary(sessionId);
      throw new ManagementError(403, t.noAccess);
    },
    summary,
    // #38 is read by the registration adapter, which already cleans the query and the sort.
    people: (sessionId, query) =>
      apiRegistration(actor, lang).sessionRegistrations(sessionId, query),
    async checkIn(sessionId, keyword, note) {
      const key = keyword.trim();
      if (!validKeyword(key))
        throw new ManagementError(400, t.keywordError, { keyword: t.keywordError });
      const dto = await api<CheckInDto>(`/sessions/${sessionId}/attendance/check-in`, {
        method: "POST",
        // BR-30: the note is only sent for the Absent → Attended correction.
        json: note === undefined ? { keyword: key } : { keyword: key, note: note.trim() },
      });
      // An Attended registration always carries its check-in time (FR-ST-03).
      if (!dto.checkInAt) throw new ManagementError(502, t.noCheckInTime);
      return {
        fullName: dto.participantName,
        checkInAt: dto.checkInAt,
        alreadyAttended: dto.alreadyCheckedIn,
      };
    },
    finalize: (sessionId) =>
      api<{ markedAbsent: number }>(`/sessions/${sessionId}/attendance/finalize`, {
        method: "POST",
      }),
  };
}
