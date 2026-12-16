import { api, toPage, type ApiPage } from "../api/client.server";
import { rolesOf } from "../auth/session.server";
import { defaultLang, type Lang } from "../i18n/lang";
import publicText from "../i18n/messages/public";
import { ManagementError, type Actor, type Status } from "../management/contracts";
import {
  publicStatuses,
  registrationStatuses,
  type MyRegistration,
  type PublicSession,
  type PublicStatus,
  type RegistrationGateway,
  type RegistrationSource,
  type RegistrationStatus,
  type SessionRegistration,
} from "./contracts";

// Payloads of the endpoints used here (api-contract.md mục 2; use cases FR-PA-02…06, FR-OR-06…08).
type EventListItem = {
  id: number;
  name: string;
  status: Status;
  categoryName: string;
  organiserName: string;
  organization: string | null;
  startAt: string;
  endAt: string;
  createdAt: string;
  availableSeats: number;
};
type EventSession = {
  id: number;
  title: string;
  startAt: string;
  endAt: string;
  venueName: string;
  capacity: number;
  waitlistCount: number;
  availableSeats: number;
  speakers: string[];
};
type EventDetail = {
  id: number;
  name: string;
  description: string | null;
  status: Status;
  categoryName: string;
  organiser: {
    fullName: string;
    organization: string | null;
    email: string;
    phone: string | null;
  };
  startAt: string;
  endAt: string;
  registrationDeadline: string;
  sessions: EventSession[];
};
type RegistrationResult = {
  id: number;
  code: string;
  sessionId: number;
  status: RegistrationStatus;
  waitlistPosition: number | null;
};
type MyRegistrationItem = Omit<MyRegistration, "waitlistPosition"> & {
  waitlistPosition: number | null;
};
type SessionRegistrationItem = {
  id: number;
  code: string;
  fullName: string;
  email: string;
  status: RegistrationStatus;
  waitlistPosition: number | null;
  registeredAt: string;
  checkInAt: string | null;
};
type RegistrationDetail = {
  id: number;
  code: string;
  status: RegistrationStatus;
  source: RegistrationSource;
  waitlistPosition: number | null;
  registeredAt: string;
  checkInAt: string | null;
  participant: { fullName: string; email: string; phone: string | null };
  session: { id: number; title: string; startAt: string; endAt: string; venueName: string };
  event: { id: number; name: string };
  history: {
    fromStatus: RegistrationStatus | null;
    toStatus: RegistrationStatus;
    changedAt: string;
    changedById: number | null;
    changedByName: string | null;
    note: string | null;
  }[];
};
type WaitlistItem = {
  position: number;
  id: number;
  code: string;
  fullName: string;
  email: string;
  registeredAt: string;
};

const isPublic = (status: Status): status is PublicStatus =>
  (publicStatuses as readonly string[]).includes(status);
const isStatus = (value: unknown): value is RegistrationStatus =>
  typeof value === "string" && Object.hasOwn(registrationStatuses, value);
const isId = (value: number) => Number.isInteger(value) && value >= 1;
// Unit of the "Đơn vị tổ chức" column: the organisation, else the Organiser's name.
const unit = (organization: string | null, fullName: string) => organization || fullName;
// Safety stop for reading every page of #36 (100 items each).
const maxPages = 50;

// Values the API would reject with 400 are dropped (api-contract.md mục 1.3, 1.5):
// ids are positive integers, dates are `yyyy-MM-dd`, `q` is at most 200 characters.
const validators: Record<string, (value: string) => string | undefined> = {
  q: (value) => value.slice(0, 200),
  categoryId: (value) => (isId(Number(value)) ? value : undefined),
  eventId: (value) => (isId(Number(value)) ? value : undefined),
  from: (value) => (/^\d{4}-\d{2}-\d{2}$/.test(value) ? value : undefined),
  to: (value) => (/^\d{4}-\d{2}-\d{2}$/.test(value) ? value : undefined),
  status: (value) => (isStatus(value) ? value : undefined),
};

// Keeps only the query keys an endpoint accepts; an unknown `sort` falls back to the default
// order instead of failing the page with 400 (same behaviour as the mock).
function pick(
  query: URLSearchParams,
  keys: (keyof typeof validators)[],
  sorts: string[],
  defaults: Record<string, string> = {},
) {
  const result = new URLSearchParams(defaults);
  for (const key of keys) {
    const raw = query.get(key)?.trim();
    const value = raw ? validators[key](raw) : undefined;
    if (value) result.set(key, value);
  }
  const sort = query.get("sort");
  if (sort && sorts.includes(sort.replace(/^-/, ""))) result.set("sort", sort);
  for (const key of ["page", "pageSize"]) {
    const value = Number(query.get(key));
    if (Number.isInteger(value) && value >= 1) result.set(key, String(Math.min(value, 100)));
  }
  return result;
}

// Reason shown at a session when registration is not possible (FR-PA-03 4a, BR-22.1–2).
// The backend still decides when registering (422 REGISTRATION_CLOSED).
function closedReason(event: EventDetail, session: EventSession, lang: Lang) {
  const t = publicText[lang];
  if (event.status === "RegistrationClosed") return t.closedRegistration;
  if (event.status === "Completed") return t.closedCompleted;
  if (event.status === "Cancelled") return t.closedCancelled;
  if (event.status !== "Published") return t.closedNotOpen;
  if (Date.parse(event.registrationDeadline) <= Date.now()) return t.closedDeadline;
  if (Date.parse(session.startAt) <= Date.now()) return t.closedStarted;
  return undefined;
}

const sessionRegistration = (item: SessionRegistrationItem): SessionRegistration => ({
  id: item.id,
  code: item.code,
  fullName: item.fullName,
  email: item.email,
  status: item.status,
  waitlistPosition: item.waitlistPosition ?? undefined,
  registeredAt: item.registeredAt,
  checkInAt: item.checkInAt,
});

export function apiRegistration(
  actor: Actor | null,
  lang: Lang = defaultLang,
): RegistrationGateway {
  const t = publicText[lang];
  const participant = actor ? rolesOf(actor).includes("Participant") : false;

  // GET /me/registrations (#36), every page: the screens filter and group the whole list.
  async function allMine(query: URLSearchParams) {
    const items: MyRegistration[] = [];
    for (let page = 1; page <= maxPages; page++) {
      const filter = pick(query, ["eventId", "status"], ["sessionStartAt", "registeredAt"], {
        sort: "sessionStartAt",
      });
      filter.set("page", String(page));
      filter.set("pageSize", "100");
      const result = await api<ApiPage<MyRegistrationItem>>("/me/registrations", {
        query: filter,
      });
      items.push(
        ...result.items.map((item) => ({
          ...item,
          waitlistPosition: item.waitlistPosition ?? undefined,
        })),
      );
      if (!result.items.length || page >= result.totalPages) break;
    }
    return items;
  }

  return {
    // #16 is public: called without the token so every role sees only public events (BR-15).
    async listPublicEvents(query) {
      const filter = pick(
        query,
        ["q", "categoryId", "from", "to"],
        ["startAt", "name", "createdAt"],
        {
          pageSize: "12",
        },
      );
      const result = await api<ApiPage<EventListItem>>("/events", {
        query: filter,
        anonymous: true,
      });
      return toPage(
        { ...result, items: result.items.filter((item) => isPublic(item.status)) },
        (item) => ({
          id: item.id,
          name: item.name,
          categoryName: item.categoryName,
          organiserName: unit(item.organization, item.organiserName),
          startAt: item.startAt,
          endAt: item.endAt,
          createdAt: item.createdAt,
          status: item.status as PublicStatus,
          seatsLeft: item.availableSeats,
        }),
      );
    },

    // #7, public (FR-AD-04).
    async publicCategories() {
      const categories = await api<{ id: number; name: string }[]>("/categories", {
        anonymous: true,
      });
      return categories
        .map(({ id, name }) => ({ id, name }))
        .sort((a, b) => a.name.localeCompare(b.name, "vi"));
    },

    // #17 without the token: Draft/Cancelled are 404 for everyone on the public page (FR-PA-03 1a).
    async publicEvent(id) {
      if (!isId(id)) throw new ManagementError(404, t.eventNotFound);
      const [event, mine] = await Promise.all([
        api<EventDetail>(`/events/${id}`, { anonymous: true }),
        participant ? allMine(new URLSearchParams({ eventId: String(id) })) : [],
      ]);
      if (!isPublic(event.status)) throw new ManagementError(404, t.eventNotFound);
      return {
        event: {
          id: event.id,
          name: event.name,
          description: event.description ?? "",
          categoryName: event.categoryName,
          organiserName: unit(event.organiser.organization, event.organiser.fullName),
          startAt: event.startAt,
          endAt: event.endAt,
          registrationDeadline: event.registrationDeadline,
          status: event.status,
        },
        contact: {
          fullName: event.organiser.fullName,
          phone: event.organiser.phone ?? undefined,
          email: event.organiser.email,
        },
        sessions: [...event.sessions]
          .sort((a, b) => a.startAt.localeCompare(b.startAt))
          .map((session): PublicSession => {
            const reason = closedReason(event, session, lang);
            const own = mine.find(
              (item) => item.sessionId === session.id && item.status !== "Cancelled",
            );
            return {
              id: session.id,
              title: session.title,
              startAt: session.startAt,
              endAt: session.endAt,
              venueName: session.venueName,
              // #17 only returns the speakers' names.
              speakers: session.speakers.map((fullName) => ({ fullName })),
              capacity: session.capacity,
              seatsLeft: session.availableSeats,
              waitlistCount: session.waitlistCount,
              registrationOpen: !reason,
              closedReason: reason,
              myRegistration: own && {
                id: own.id,
                code: own.code,
                status: own.status,
                waitlistPosition: own.waitlistPosition,
              },
            };
          }),
      };
    },

    // #35. The result has no session title, so it is read from #39 (FR-PA-04 step 4).
    async register(sessionId) {
      const result = await api<RegistrationResult>(`/sessions/${sessionId}/registrations`, {
        method: "POST",
      });
      let sessionTitle = "";
      try {
        sessionTitle = (await api<RegistrationDetail>(`/registrations/${result.id}`)).session.title;
      } catch (error) {
        // The registration is already saved; the title is only a label. A redirect (Response) is rethrown.
        if (!(error instanceof ManagementError)) throw error;
      }
      return {
        id: result.id,
        code: result.code,
        status: result.status as "Confirmed" | "Waitlisted",
        waitlistPosition: result.waitlistPosition ?? undefined,
        sessionTitle,
      };
    },

    myRegistrations: allMine,

    // #37: the backend promotes the waitlist (BR-23).
    async cancel(registrationId) {
      await api(`/registrations/${registrationId}/cancel`, { method: "POST" });
    },

    // #39. `changedById = null` is the system (FR-OR-07).
    async registration(id) {
      const item = await api<RegistrationDetail>(`/registrations/${id}`);
      return {
        id: item.id,
        code: item.code,
        fullName: item.participant.fullName,
        email: item.participant.email,
        phone: item.participant.phone ?? undefined,
        status: item.status,
        waitlistPosition: item.waitlistPosition ?? undefined,
        registeredAt: item.registeredAt,
        checkInAt: item.checkInAt,
        source: item.source,
        session: item.session,
        event: { id: item.event.id, name: item.event.name },
        history: item.history.map((change) => ({
          from: change.fromStatus,
          to: change.toStatus,
          at: change.changedAt,
          by: change.changedByName ?? (change.changedById === null ? t.systemActor : "—"),
          note: change.note ?? "",
        })),
      };
    },

    // #38. The tab URL carries other keys (tab, session, view, reg) that the API does not accept.
    async sessionRegistrations(sessionId, query) {
      const filter = pick(query, ["q", "status"], ["registeredAt", "fullName", "checkInAt"], {
        pageSize: "20",
      });
      const result = await api<ApiPage<SessionRegistrationItem>>(
        `/sessions/${sessionId}/registrations`,
        { query: filter },
      );
      return toPage(result, sessionRegistration);
    },

    // #40, ordered by position, not paged.
    async waitlist(sessionId) {
      const items = await api<WaitlistItem[]>(`/sessions/${sessionId}/waitlist`);
      return items.map((item) => ({
        id: item.id,
        code: item.code,
        fullName: item.fullName,
        email: item.email,
        status: "Waitlisted",
        waitlistPosition: item.position,
        registeredAt: item.registeredAt,
        checkInAt: null,
      }));
    },
  };
}
