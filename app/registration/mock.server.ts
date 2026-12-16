import { mockAccounts } from "../auth/mock-auth.server";
import { defaultLang, type Lang } from "../i18n/lang";
import publicText from "../i18n/messages/public";
import { feedbackRecords } from "../outcomes/feedback-store.server";
import { ManagementError, type Actor, type User } from "../management/contracts";
import {
  categories,
  events,
  includes,
  mockDirectory,
  normalize,
  page,
  seed,
  sessions,
  sorted,
  venues,
  type StoredEvent,
  type StoredSession,
} from "../management/mock.server";
import {
  publicStatuses,
  registrationStatuses,
  type MyRegistration,
  type PublicEventSummary,
  type PublicSession,
  type PublicStatus,
  type RegistrationGateway,
  type RegistrationStatus,
  type SessionRegistration,
} from "./contracts";
import {
  changeStatus,
  createRegistration,
  promoteWaitlist,
  registrations,
  sessionCounts,
  systemActor,
  waitlistOf,
  waitlistPosition,
  type StoredRegistration,
} from "./store.server";

function fail(status: number, message: string, code?: string): never {
  throw new ManagementError(status, message, {}, code);
}

const isPublic = (event: StoredEvent): event is StoredEvent & { status: PublicStatus } =>
  (publicStatuses as readonly string[]).includes(event.status);
const started = (session: StoredSession) => Date.parse(session.startAt) <= Date.now();
const overlaps = (a: StoredSession, b: StoredSession) => a.startAt < b.endAt && a.endAt > b.startAt;
const venueName = (session: StoredSession) =>
  venues.find((venue) => venue.id === session.venueId)?.name ?? "—";
const eventOf = (session: StoredSession) => events.find((event) => event.id === session.eventId)!;
const organiserName = (event: StoredEvent) => {
  const owner = mockAccounts().find((user) => user.id === event.organiserId);
  return owner?.organization || owner?.fullName || "—";
};
const seatsLeft = (session: StoredSession) => {
  const { confirmed, attended } = sessionCounts(session.id);
  return Math.max(0, session.capacity - confirmed - attended);
};

// Reason shown at a session when registration is not possible (BR-22.1–2).
function closedReason(event: StoredEvent, session: StoredSession, lang: Lang) {
  const t = publicText[lang];
  if (event.status === "RegistrationClosed") return t.closedRegistration;
  if (event.status === "Completed") return t.closedCompleted;
  if (event.status === "Cancelled") return t.closedCancelled;
  if (event.status !== "Published") return t.closedNotOpen;
  if (Date.parse(event.registrationDeadline) <= Date.now()) return t.closedDeadline;
  if (started(session)) return t.closedStarted;
  return undefined;
}

// Unknown `sort` values fall back to the default order instead of failing the page.
function sortedOrDefault<T, K extends keyof T>(
  items: T[],
  query: URLSearchParams,
  keys: K[],
  fallback: string,
) {
  const sort = query.get("sort")?.replace(/^-/, "");
  const known = !sort || keys.some((key) => key === sort);
  const safe = known ? query : new URLSearchParams([...query].filter(([key]) => key !== "sort"));
  return sorted(items, safe, keys, fallback);
}

function isStatus(value: string | null): value is RegistrationStatus {
  return !!value && value in registrationStatuses;
}

// Only the messages the public pages show follow `lang`; the other error messages imitate the
// Backend and stay Vietnamese in mock mode.
export function mockRegistration(
  actor: Actor | null,
  lang: Lang = defaultLang,
): RegistrationGateway {
  const t = publicText[lang];
  seed();
  const actorId = actor ? mockAccounts().find((user) => user.email === actor.email)?.id : undefined;
  const people = () => new Map<number, User>(mockDirectory().map((user) => [user.id, user]));

  function participantOnly() {
    if (actor?.role !== "Participant" || actorId === undefined) {
      fail(403, "Chỉ Participant được thực hiện thao tác này.");
    }
    return actorId;
  }

  function managedSession(sessionId: number, attendanceRead = false) {
    const session = sessions.find((item) => item.id === sessionId);
    if (!session) fail(404, "Phiên không tồn tại.");
    const event = eventOf(session);
    const owner = actor?.role === "Organiser" && event.organiserId === actorId;
    const assigned = attendanceRead && actorId !== undefined &&
      ((actor?.role === "Staff" && event.staff.includes(actorId)) ||
        (actor?.role === "Speaker" && session.speakerIds.includes(actorId)));
    if (actor?.role !== "Admin" && !owner && !assigned)
      fail(403, "Bạn không có quyền xem lượt đăng ký của phiên này.");
    return session;
  }

  function sessionRegistrationDto(
    registration: StoredRegistration,
    users: Map<number, User>,
  ): SessionRegistration {
    const user = users.get(registration.participantId);
    return {
      id: registration.id,
      code: registration.code,
      fullName: user?.fullName ?? "—",
      email: user?.email ?? "—",
      status: registration.status,
      waitlistPosition: waitlistPosition(registration),
      registeredAt: registration.registeredAt,
      checkInAt: registration.checkInAt ?? null,
    };
  }

  function canCancel(registration: StoredRegistration, session: StoredSession) {
    return (
      (registration.status === "Confirmed" || registration.status === "Waitlisted") &&
      !started(session) &&
      eventOf(session).status !== "Cancelled"
    );
  }

  return {
    async listPublicEvents(query) {
      const q = normalize(query.get("q") ?? "");
      const from = query.get("from");
      const to = query.get("to");
      const items: PublicEventSummary[] = events
        .filter((event) => {
          // Compare Vietnam calendar dates, independently of the server time zone.
          const day = new Date(Date.parse(event.startAt) + 7 * 3_600_000)
            .toISOString()
            .slice(0, 10);
          return (
            includes(event.name, q) &&
            (!query.get("categoryId") || String(event.categoryId) === query.get("categoryId")) &&
            (!from || day >= from) &&
            (!to || day <= to)
          );
        })
        .filter(isPublic)
        .map((event) => ({
          id: event.id,
          name: event.name,
          categoryName: categories.find((item) => item.id === event.categoryId)?.name ?? "—",
          organiserName: organiserName(event),
          startAt: event.startAt,
          endAt: event.endAt,
          createdAt: event.createdAt,
          status: event.status,
          seatsLeft: sessions
            .filter((session) => session.eventId === event.id)
            .reduce((total, session) => total + seatsLeft(session), 0),
        }));
      // A status filter never widens the public set (FR-PA-02): it is ignored here.
      const paging = new URLSearchParams(query);
      if (!paging.has("pageSize")) paging.set("pageSize", "12");
      return page(
        sortedOrDefault(items, query, ["startAt", "name", "createdAt"], "startAt"),
        paging,
      );
    },

    async publicCategories() {
      return categories
        .filter((item) => !item.deleted)
        .map(({ id, name }) => ({ id, name }))
        .sort((a, b) => a.name.localeCompare(b.name, "vi"));
    },

    async publicEvent(id) {
      const event = events.find((item) => item.id === id);
      if (!event || !isPublic(event)) fail(404, t.eventNotFound);
      const owner = mockAccounts().find((user) => user.id === event.organiserId);
      const users = people();
      return {
        event: {
          id: event.id,
          name: event.name,
          description: event.description,
          categoryName: categories.find((item) => item.id === event.categoryId)?.name ?? "—",
          organiserName: organiserName(event),
          startAt: event.startAt,
          endAt: event.endAt,
          registrationDeadline: event.registrationDeadline,
          status: event.status,
        },
        contact: {
          fullName: owner?.fullName ?? "—",
          phone: owner?.phone,
          email: owner?.email ?? "—",
        },
        sessions: sessions
          .filter((session) => session.eventId === id)
          .sort((a, b) => a.startAt.localeCompare(b.startAt))
          .map((session): PublicSession => {
            const reason = closedReason(event, session, lang);
            const mine =
              actor?.role === "Participant"
                ? registrations.find(
                    (item) =>
                      item.sessionId === session.id &&
                      item.participantId === actorId &&
                      item.status !== "Cancelled",
                  )
                : undefined;
            return {
              id: session.id,
              title: session.title,
              startAt: session.startAt,
              endAt: session.endAt,
              venueName: venueName(session),
              speakers: session.speakerIds.flatMap((speakerId) => {
                const user = users.get(speakerId);
                return user ? [{ fullName: user.fullName, organization: user.organization }] : [];
              }),
              capacity: session.capacity,
              seatsLeft: seatsLeft(session),
              waitlistCount: sessionCounts(session.id).waitlisted,
              registrationOpen: !reason,
              closedReason: reason,
              myRegistration: mine && {
                id: mine.id,
                code: mine.code,
                status: mine.status,
                waitlistPosition: waitlistPosition(mine),
              },
            };
          }),
      };
    },

    async register(sessionId) {
      const participantId = participantOnly();
      const session = sessions.find((item) => item.id === sessionId);
      if (!session) fail(404, "Phiên không tồn tại.");
      const event = eventOf(session);
      // Checks run in the BR-22 order: open, not registered, no schedule conflict.
      const reason = closedReason(event, session, lang);
      if (reason) fail(422, reason + ".", "REGISTRATION_CLOSED");
      const mine = registrations.filter((item) => item.participantId === participantId);
      if (mine.some((item) => item.sessionId === session.id && item.status !== "Cancelled")) {
        fail(409, "Bạn đã đăng ký phiên này", "ALREADY_REGISTERED");
      }
      const conflict = mine
        .filter((item) => ["Confirmed", "Waitlisted", "Attended"].includes(item.status))
        .map((item) => sessions.find((other) => other.id === item.sessionId))
        .find((other) => other && other.id !== session.id && overlaps(other, session));
      if (conflict) fail(409, `Trùng giờ với phiên "${conflict.title}".`, "SCHEDULE_CONFLICT");

      const status = seatsLeft(session) > 0 ? "Confirmed" : "Waitlisted";
      const registration = createRegistration({
        sessionId,
        participantId,
        status,
        by: actor!.fullName,
      });
      return {
        id: registration.id,
        code: registration.code,
        status,
        waitlistPosition: waitlistPosition(registration),
        sessionTitle: session.title,
      };
    },

    async myRegistrations(query) {
      const participantId = participantOnly();
      const status = query.get("status");
      const eventId = query.get("eventId");
      const items = registrations.flatMap((registration): MyRegistration[] => {
        const session = sessions.find((item) => item.id === registration.sessionId);
        if (!session || registration.participantId !== participantId) return [];
        const event = eventOf(session);
        if (isStatus(status) && registration.status !== status) return [];
        if (eventId && String(event.id) !== eventId) return [];
        return [
          {
            id: registration.id,
            code: registration.code,
            status: registration.status,
            waitlistPosition: waitlistPosition(registration),
            registeredAt: registration.registeredAt,
            eventId: event.id,
            eventName: event.name,
            eventStatus: event.status,
            sessionId: session.id,
            sessionTitle: session.title,
            sessionStartAt: session.startAt,
            sessionEndAt: session.endAt,
            venueName: venueName(session),
            canCancel: canCancel(registration, session),
            // Temporary until the feedback store exists (FR-PA-07): one feedback per Attended place.
            canFeedback: registration.status === "Attended" && event.status !== "Cancelled" &&
              !feedbackRecords.has(registration.id),
          },
        ];
      });
      return sortedOrDefault(items, query, ["sessionStartAt", "registeredAt"], "sessionStartAt");
    },

    async cancel(registrationId) {
      const participantId = participantOnly();
      const registration = registrations.find((item) => item.id === registrationId);
      if (!registration) fail(404, "Lượt đăng ký không tồn tại.");
      if (registration.participantId !== participantId) {
        fail(403, "Bạn không có quyền với lượt đăng ký này.");
      }
      const session = sessions.find((item) => item.id === registration.sessionId)!;
      if (!canCancel(registration, session)) {
        fail(
          422,
          started(session)
            ? "Phiên đã bắt đầu, không thể hủy lượt."
            : "Lượt đăng ký không còn ở trạng thái có thể hủy.",
          "INVALID_STATE",
        );
      }
      const wasConfirmed = registration.status === "Confirmed";
      changeStatus(registration, "Cancelled", actor!.fullName);
      if (wasConfirmed) promoteWaitlist(session.id, session.capacity);
    },

    async registration(id) {
      const registration = registrations.find((item) => item.id === id);
      if (!registration) fail(404, "Lượt đăng ký không tồn tại.");
      const session = sessions.find((item) => item.id === registration.sessionId)!;
      const event = eventOf(session);
      const allowed =
        actor?.role === "Admin" ||
        (actor?.role === "Organiser" && event.organiserId === actorId) ||
        (actor?.role === "Participant" && registration.participantId === actorId);
      if (!allowed) fail(403, "Bạn không có quyền xem lượt đăng ký này.");
      const users = people();
      return {
        ...sessionRegistrationDto(registration, users),
        source: registration.source,
        phone: users.get(registration.participantId)?.phone,
        session: {
          id: session.id,
          title: session.title,
          startAt: session.startAt,
          endAt: session.endAt,
          venueName: venueName(session),
        },
        event: { id: event.id, name: event.name },
        history: registration.history.map((change) =>
          change.by === systemActor ? { ...change, by: t.systemActor } : change,
        ),
      };
    },

    async sessionRegistrations(sessionId, query) {
      const session = managedSession(sessionId, true);
      const q = normalize(query.get("q") ?? "");
      const status = query.get("status");
      const users = people();
      const items = registrations
        .filter(
          (item) => item.sessionId === session.id &&
            (actor?.role !== "Staff" || item.status === "Confirmed" || item.status === "Attended" || item.status === "Absent") &&
            (!isStatus(status) || item.status === status),
        )
        .map((item) => sessionRegistrationDto(item, users))
        .filter(
          (item) => includes(item.fullName, q) || includes(item.email, q) || includes(item.code, q),
        );
      return page(
        sortedOrDefault(items, query, ["registeredAt", "fullName", "checkInAt"], "registeredAt"),
        query,
      );
    },

    async waitlist(sessionId) {
      const session = managedSession(sessionId);
      const users = people();
      return waitlistOf(session.id).map((item) => sessionRegistrationDto(item, users));
    },
  };
}
