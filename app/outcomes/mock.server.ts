import { ManagementError, type Actor } from "../management/contracts";
import {
  events,
  includes,
  mockDirectory,
  normalize,
  page,
  seed,
  sessions,
  sorted,
} from "../management/mock.server";
import { registrations } from "../registration/store.server";
import {
  commentLimit,
  type EligibilityRow,
  type FeedbackEntry,
  type OutcomesGateway,
} from "./contracts";
import { feedbackRecords } from "./feedback-store.server";

type Issued = { id: number; eventId: number; participantId: number; issuedAt: string };
const certificates = new Map<string, Issued>();
const certificateKey = (eventId: number, participantId: number) => eventId + ":" + participantId;
let nextId = 1;
let nextFeedbackId = 1;

function fail(
  status: number,
  message: string,
  fields: Record<string, string> = {},
  code?: string,
): never {
  throw new ManagementError(status, message, fields, code);
}

export function certificateNumber(id: number, issuedAt: string) {
  const year = new Intl.DateTimeFormat("en", {
    year: "numeric",
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(new Date(issuedAt));
  return "SEV-" + year + "-" + String(id).padStart(6, "0");
}

export function mockOutcomes(actor: Actor): OutcomesGateway {
  seed();
  const users = new Map(mockDirectory().map((user) => [user.id, user]));
  const actorId = [...users.values()].find((user) => user.email === actor.email)?.id;
  const manages = (organiserId: number) =>
    actor.role === "Admin" || (actor.role === "Organiser" && organiserId === actorId);
  function eventById(id: number) {
    const event = events.find((item) => item.id === id);
    if (!event) fail(404, "Không tìm thấy sự kiện.");
    return event;
  }
  function managedEvent(id: number) {
    const event = eventById(id);
    if (!manages(event.organiserId)) fail(403, "Bạn không có quyền với sự kiện này.");
    return event;
  }
  function eligibilityRows(eventId: number) {
    const event = managedEvent(eventId);
    const sessionIds = new Set(
      sessions.filter((session) => session.eventId === eventId).map((session) => session.id),
    );
    const rows = new Map<number, EligibilityRow>();
    for (const item of registrations) {
      if (
        !sessionIds.has(item.sessionId) ||
        item.status === "Waitlisted" ||
        item.status === "Cancelled"
      )
        continue;
      const user = users.get(item.participantId);
      const row = rows.get(item.participantId) ?? {
        participantId: item.participantId,
        fullName: user?.fullName ?? "—",
        email: user?.email ?? "",
        attended: 0,
        totalSessions: 0,
        eligible: false,
        certificateId: certificates.get(certificateKey(eventId, item.participantId))?.id ?? null,
      };
      row.totalSessions++;
      if (item.status === "Attended") row.attended++;
      rows.set(item.participantId, row);
    }
    const completed = event.status === "Completed";
    for (const row of rows.values()) {
      // Schema default. The real adapter will pass through the API's eligible flag.
      row.eligible = completed && row.attended > 0 && row.attended * 100 >= 80 * row.totalSessions;
    }
    return { completed, rows: [...rows.values()] };
  }
  function certificateDto(item: Issued) {
    return {
      id: item.id,
      eventName: eventById(item.eventId).name,
      issuedAt: item.issuedAt,
      number: certificateNumber(item.id, item.issuedAt),
    };
  }

  return {
    async sendFeedback(registrationId, rating, comment) {
      const item = registrations.find((record) => record.id === registrationId);
      if (!item) fail(404, "Không tìm thấy lượt đăng ký.");
      if (actor.role !== "Participant" || item.participantId !== actorId)
        fail(403, "Bạn không sở hữu lượt đăng ký này.");
      if (feedbackRecords.has(item.id)) fail(409, "Bạn đã đánh giá phiên này.");
      const session = sessions.find((session) => session.id === item.sessionId);
      if (
        !session ||
        item.status !== "Attended" ||
        eventById(session.eventId).status === "Cancelled"
      ) {
        fail(422, "Lượt đăng ký này hiện chưa thể đánh giá.", {}, "INVALID_STATE");
      }
      const fields: Record<string, string> = {};
      if (!Number.isInteger(rating) || rating < 1 || rating > 5)
        fields.rating = "Chọn điểm từ 1 đến 5 sao.";
      if ([...comment].length > commentLimit) fields.comment = "Nhận xét tối đa 1.000 ký tự.";
      if (Object.keys(fields).length) fail(400, "Kiểm tra điểm và nhận xét.", fields);
      feedbackRecords.set(item.id, {
        id: nextFeedbackId++,
        rating,
        comment: comment.trim(),
        createdAt: new Date().toISOString(),
      });
    },
    async feedback(sessionId, query) {
      const session = sessions.find((item) => item.id === sessionId);
      if (!session) fail(404, "Không tìm thấy phiên.");
      const speaker = actor.role === "Speaker";
      if (
        speaker
          ? actorId === undefined || !session.speakerIds.includes(actorId)
          : !manages(eventById(session.eventId).organiserId)
      ) {
        fail(403, "Bạn không có quyền xem đánh giá của phiên này.");
      }
      const all = registrations.flatMap((item): FeedbackEntry[] => {
        if (item.sessionId !== sessionId) return [];
        const feedback = feedbackRecords.get(item.id);
        if (!feedback) return [];
        return [
          {
            ...feedback,
            participantName: speaker ? null : (users.get(item.participantId)?.fullName ?? null),
          },
        ];
      });
      const rating = Number(query.get("rating"));
      const filtered = rating ? all.filter((item) => item.rating === rating) : all;
      return {
        averageRating: all.length
          ? all.reduce((sum, item) => sum + item.rating, 0) / all.length
          : null,
        totalFeedback: all.length,
        page: page(sorted(filtered, query, ["createdAt", "rating"], "-createdAt"), query),
      };
    },
    async eligibility(eventId, query) {
      const { rows, completed } = eligibilityRows(eventId);
      const q = normalize(query.get("q") ?? "");
      const eligible = query.get("eligible");
      const filtered = rows.filter(
        (row) =>
          (includes(row.fullName, q) || includes(row.email, q)) &&
          ((eligible !== "true" && eligible !== "false") || row.eligible === (eligible === "true")),
      );
      return {
        completed,
        eligibleCount: rows.filter((row) => row.eligible).length,
        issuedCount: rows.filter((row) => row.certificateId !== null).length,
        rows: page(sorted(filtered, query, ["fullName"], "fullName"), query),
      };
    },
    async issue(eventId) {
      const { rows, completed } = eligibilityRows(eventId);
      if (!completed) fail(422, "Chỉ cấp sau khi sự kiện hoàn thành.", {}, "INVALID_STATE");
      const issuedAt = new Date().toISOString();
      let issued = 0;
      // This mock writes synchronously so competing calls in the same process cannot issue twice.
      for (const row of rows) {
        const key = certificateKey(eventId, row.participantId);
        if (!row.eligible || certificates.has(key)) continue;
        certificates.set(key, {
          id: nextId++,
          eventId,
          participantId: row.participantId,
          issuedAt,
        });
        issued++;
      }
      return { issued };
    },
    async myCertificates() {
      if (actor.role !== "Participant")
        fail(403, "Chỉ Participant có danh sách chứng nhận cá nhân.");
      return [...certificates.values()]
        .filter((item) => item.participantId === actorId)
        .sort((a, b) => b.issuedAt.localeCompare(a.issuedAt) || b.id - a.id)
        .map(certificateDto);
    },
    async certificate(id) {
      const item = [...certificates.values()].find((cert) => cert.id === id);
      if (!item) fail(404, "Không tìm thấy chứng nhận.");
      const event = eventById(item.eventId);
      if (
        !(actor.role === "Participant" && item.participantId === actorId) &&
        !manages(event.organiserId)
      ) {
        fail(403, "Bạn không có quyền xem chứng nhận này.");
      }
      const owner = users.get(event.organiserId);
      return {
        ...certificateDto(item),
        fullName: users.get(item.participantId)?.fullName ?? "—",
        organisation: owner?.organization || owner?.fullName || "—",
        startAt: event.startAt,
        endAt: event.endAt,
      };
    },
  };
}
