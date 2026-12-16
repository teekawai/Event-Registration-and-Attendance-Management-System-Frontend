import { defaultLang, type Lang } from "../i18n/lang";
import attendance from "../i18n/messages/attendance";
import { ManagementError, type Actor } from "../management/contracts";
import {
  events,
  mockDirectory,
  normalize,
  seed,
  sessions,
  venues,
  type StoredEvent,
  type StoredSession,
} from "../management/mock.server";
import { mockRegistration } from "../registration/mock.server";
import { changeStatus, registrations } from "../registration/store.server";
import { checkInLead, validKeyword, type AttendanceGateway } from "./contracts";

function summarize(session: StoredSession) {
  const totals = { Confirmed: 0, Attended: 0, Absent: 0, Waitlisted: 0, Cancelled: 0 };
  for (const item of registrations) {
    if (item.sessionId === session.id) totals[item.status]++;
  }
  const denominator = totals.Attended + totals.Absent;
  return {
    capacity: session.capacity,
    attended: totals.Attended,
    absent: totals.Absent,
    confirmed: totals.Confirmed,
    waitlisted: totals.Waitlisted,
    cancelled: totals.Cancelled,
    attendanceRate: denominator ? (100 * totals.Attended) / denominator : null,
  };
}

function sessionDto(session: StoredSession, event: StoredEvent) {
  return {
    id: session.id,
    title: session.title,
    eventName: event.name,
    eventStatus: event.status,
    venueName: venues.find((venue) => venue.id === session.venueId)?.name ?? "—",
    startAt: session.startAt,
    endAt: session.endAt,
  };
}

// Mock messages imitate Backend validation and stay Vietnamese; only the FE keyword check follows `lang`.
export function mockAttendance(
  actor: Actor,
  clock = Date.now,
  lang: Lang = defaultLang,
): AttendanceGateway {
  const keywordError = attendance[lang].keywordError;
  seed();
  const actorId = mockDirectory().find((user) => user.email === actor.email)?.id;
  const staff = actor.role === "Staff";

  function assigned(session: StoredSession, event: StoredEvent) {
    return (
      actorId !== undefined &&
      (staff
        ? event.staff.includes(actorId)
        : actor.role === "Speaker" && session.speakerIds.includes(actorId))
    );
  }

  function access(id: number, write = false) {
    if (write && !staff) throw new ManagementError(403, "Chỉ Staff được điểm danh.");
    const session = sessions.find((item) => item.id === id);
    const event = session && events.find((item) => item.id === session.eventId);
    if (!session || !event) throw new ManagementError(404, "Không tìm thấy phiên.");
    if (!assigned(session, event))
      throw new ManagementError(403, "Bạn không còn quyền truy cập phiên này.");
    return { session, event };
  }

  return {
    async list() {
      const now = clock();
      const group = (session: StoredSession) =>
        now > Date.parse(session.endAt) ? 2 : now < Date.parse(session.startAt) ? 1 : 0;
      const items = sessions
        .flatMap((session) => {
          const event = events.find((item) => item.id === session.eventId);
          if (!event || !assigned(session, event)) return [];
          return [{ session, event }];
        })
        .sort(
          (a, b) =>
            (staff ? group(a.session) - group(b.session) : 0) ||
            (staff && group(a.session) === 2
              ? b.session.startAt.localeCompare(a.session.startAt)
              : a.session.startAt.localeCompare(b.session.startAt)),
        );
      return {
        hasAssignment: staff
          ? actorId !== undefined && events.some((event) => event.staff.includes(actorId))
          : items.length > 0,
        sessions: items.map(({ session, event }) => {
          const summary = summarize(session);
          return {
            ...sessionDto(session, event),
            summary,
            // FR-SP-01 (#34): seats in use only, without Waitlisted and Cancelled.
            registrationCount: summary.attended + summary.confirmed + summary.absent,
          };
        }),
      };
    },
    async session(id) {
      const { session, event } = access(id);
      return sessionDto(session, event);
    },
    async summary(id) {
      return summarize(access(id).session);
    },
    async people(id, query) {
      access(id);
      return mockRegistration(actor, lang).sessionRegistrations(id, query);
    },
    async checkIn(id, keyword, note = "") {
      const { session, event } = access(id, true);
      const key = normalize(keyword);
      const reason = note.trim();
      if (!validKeyword(key))
        throw new ManagementError(400, keywordError, { keyword: keywordError });
      const directory = new Map(mockDirectory().map((user) => [user.id, user]));
      const candidates = registrations.filter(
        (item) =>
          item.sessionId === id &&
          (key.includes("@")
            ? normalize(directory.get(item.participantId)?.email ?? "") === key
            : normalize(item.code) === key),
      );
      const item = candidates.find((record) => record.status !== "Cancelled") ?? candidates.at(-1);
      if (!item) throw new ManagementError(404, "Không tìm thấy lượt đăng ký trong phiên này.");
      const fullName = directory.get(item.participantId)?.fullName ?? item.code;
      if (item.status === "Attended" && item.checkInAt) {
        return { fullName, checkInAt: item.checkInAt, alreadyAttended: true };
      }
      if (
        event.status === "Cancelled" ||
        item.status === "Cancelled" ||
        item.status === "Waitlisted"
      ) {
        throw new ManagementError(
          422,
          "Sự kiện hoặc lượt đã bị hủy, hoặc lượt đang trong danh sách chờ.",
          {},
          "CHECKIN_NOT_ALLOWED",
        );
      }
      const now = clock();
      if (item.status === "Absent") {
        // Phase 4 mock BR-30: allow a documented correction after endAt until event completion.
        if (event.status === "Completed")
          throw new ManagementError(422, "Sự kiện đã hoàn tất.", {}, "CHECKIN_NOT_ALLOWED");
        if (!reason || reason.length > 500) {
          const message = "Nhập lý do sửa từ 1 đến 500 ký tự.";
          throw new ManagementError(400, message, { note: message });
        }
      } else if (
        event.status === "Completed" ||
        now < Date.parse(session.startAt) - checkInLead ||
        now > Date.parse(session.endAt)
      ) {
        throw new ManagementError(
          422,
          "Đã ngoài khung giờ check-in hoặc sự kiện đã hoàn tất.",
          {},
          "CHECKIN_NOT_ALLOWED",
        );
      }
      item.checkInAt = new Date(now).toISOString();
      changeStatus(item, "Attended", actor.fullName, reason, item.checkInAt);
      return { fullName, checkInAt: item.checkInAt, alreadyAttended: false };
    },
    async finalize(id) {
      const { session, event } = access(id, true);
      const now = clock();
      if (now <= Date.parse(session.endAt) || event.status === "Cancelled") {
        throw new ManagementError(
          422,
          "Chỉ chốt được phiên đã kết thúc và chưa bị hủy.",
          {},
          "INVALID_STATE",
        );
      }
      const pending = registrations.filter(
        (item) => item.sessionId === id && item.status === "Confirmed",
      );
      const at = new Date(now).toISOString();
      for (const item of pending) changeStatus(item, "Absent", actor.fullName, "", at);
      return { markedAbsent: pending.length };
    },
  };
}
