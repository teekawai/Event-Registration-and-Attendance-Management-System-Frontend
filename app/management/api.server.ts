import { primaryRole, isRole, type Role } from "../auth/auth";
import { api, toPage, type ApiPage } from "../api/client.server";
import { defaultLang, type Lang } from "../i18n/lang";
import management from "../i18n/messages/management";
import {
  ManagementError,
  type Actor,
  type AssignedSession,
  type Category,
  type Change,
  type Command,
  type Event,
  type ExecuteResult,
  type ManagementGateway,
  type Page,
  type Session,
  type Status,
  type User,
  type Venue,
} from "./contracts";

// HTTP adapter of ManagementGateway (endpoints #4–#34 of api-contract.md).
// Business rules stay in the API; this module only maps requests, responses and errors.

type UserDto = {
  id: number;
  email: string;
  fullName: string;
  roles: string[];
  phone: string | null;
  organization: string | null;
  isActivated: boolean;
  createdAt: string;
};
type OrganiserOptionDto = { id: number; fullName: string; organization: string | null };
type CategoryDto = { id: number; name: string; description: string | null; eventCount: number };
type EventListItemDto = {
  id: number;
  name: string;
  status: Status;
  categoryId: number;
  categoryName: string;
  organiserId: number;
  organiserName: string;
  organization: string | null;
  startAt: string;
  endAt: string;
  registrationDeadline: string;
  createdAt: string;
};
type SessionDto = {
  id: number;
  title: string;
  startAt: string;
  endAt: string;
  venueId: number;
  venueName: string;
  capacity: number;
  confirmedCount: number;
  waitlistCount: number;
  availableSeats: number;
  speakers: string[];
};
type EventDetailDto = {
  id: number;
  name: string;
  description: string | null;
  status: Status;
  categoryId: number;
  categoryName: string;
  organiser: {
    id: number;
    fullName: string;
    organization: string | null;
    email: string;
    phone: string | null;
  };
  startAt: string;
  endAt: string;
  registrationDeadline: string;
  createdAt: string;
  sessions: SessionDto[];
};
type HistoryDto = {
  fromStatus: Status | null;
  toStatus: Status;
  changedByName: string;
  changedAt: string;
  note: string | null;
};
type PersonDto = {
  userId: number;
  email: string;
  fullName: string;
  phone: string | null;
  organization: string | null;
  isActivated: boolean;
};
type AssignResultDto = PersonDto & { accountCreated: boolean; activationCode: string | null };
type AssignedSessionDto = {
  sessionId: number;
  sessionTitle: string;
  startAt: string;
  endAt: string;
  eventName: string;
};

// Event state diagram (01-business-rules.md mục 2); FR-OR-02 shows only the valid buttons, the API still checks.
const nextStatuses: Record<Status, Status[]> = {
  Draft: ["Published", "Cancelled"],
  Published: ["RegistrationClosed", "Cancelled"],
  RegistrationClosed: ["Completed", "Cancelled"],
  Completed: [],
  Cancelled: [],
};

const orNull = (value: string) => value.trim() || null;
const orEmpty = (value: string | null | undefined) => value ?? "";

function rolesOf(values: string[]): Role[] {
  return values.filter(isRole);
}

function userFrom(dto: UserDto): User {
  const roles = rolesOf(dto.roles);
  return {
    id: dto.id,
    email: dto.email,
    fullName: dto.fullName,
    roles,
    role: roles.length ? primaryRole(roles) : "Participant",
    phone: dto.phone ?? undefined,
    organization: dto.organization ?? undefined,
    createdAt: dto.createdAt,
    isActivated: dto.isActivated,
  };
}

function personFrom(dto: PersonDto, role: Role): User {
  return {
    id: dto.userId,
    email: dto.email,
    fullName: dto.fullName,
    role,
    phone: dto.phone ?? undefined,
    organization: dto.organization ?? undefined,
    createdAt: "",
    isActivated: dto.isActivated,
  };
}

function eventFromList(dto: EventListItemDto): Event {
  return {
    id: dto.id,
    name: dto.name,
    description: "",
    status: dto.status,
    categoryId: dto.categoryId,
    categoryName: dto.categoryName,
    organiserId: dto.organiserId,
    organiserName: dto.organization || dto.organiserName,
    startAt: dto.startAt,
    endAt: dto.endAt,
    registrationDeadline: dto.registrationDeadline,
    createdAt: dto.createdAt,
  };
}

function eventFromDetail(dto: EventDetailDto): Event {
  return {
    id: dto.id,
    name: dto.name,
    description: orEmpty(dto.description),
    status: dto.status,
    categoryId: dto.categoryId,
    categoryName: dto.categoryName,
    organiserId: dto.organiser.id,
    organiserName: dto.organiser.organization || dto.organiser.fullName,
    startAt: dto.startAt,
    endAt: dto.endAt,
    registrationDeadline: dto.registrationDeadline,
    createdAt: dto.createdAt,
  };
}

// FR-PA-03: confirmedCount already counts Confirmed + Attended (seats taken); the API has no separate
// Attended or total count per session, so `attended` stays 0 and the UI shows confirmed + attended = confirmedCount.
function sessionFrom(dto: SessionDto, speakers: User[]): Session {
  return {
    id: dto.id,
    title: dto.title,
    startAt: dto.startAt,
    endAt: dto.endAt,
    venueId: dto.venueId,
    venueName: dto.venueName,
    capacity: dto.capacity,
    confirmed: dto.confirmedCount,
    waitlisted: dto.waitlistCount,
    attended: 0,
    registrations: dto.confirmedCount + dto.waitlistCount,
    speakers,
  };
}

function changeFrom(dto: HistoryDto): Change {
  return {
    from: dto.fromStatus,
    to: dto.toStatus,
    at: dto.changedAt,
    by: dto.changedByName,
    note: orEmpty(dto.note),
  };
}

// page ≥ 1 and pageSize 1–100, integers (api-contract.md mục 1.5; default pageSize 10).
export function paging(query: URLSearchParams) {
  const integer = (key: string, fallback: number) => {
    const value = Number(query.get(key));
    return Number.isInteger(value) && value >= 1 ? value : fallback;
  };
  return { page: integer("page", 1), pageSize: Math.min(100, integer("pageSize", 10)) };
}

// Sort fields allowed by each list endpoint (FR-AD-01, FR-AD-05, FR-AD-07); others are dropped
// before calling the API, which would answer 400 for them.
const sortFields = {
  events: ["startAt", "name", "createdAt"],
  users: ["fullName", "email", "createdAt"],
  venues: ["name", "capacity", "createdAt"],
};

export function listQuery(
  query: URLSearchParams,
  filters: string[],
  sorts: string[],
  rename: Record<string, string> = {},
) {
  const result = new URLSearchParams();
  for (const key of ["q", ...filters]) {
    const value = query.get(key)?.trim();
    if (value) result.set(rename[key] ?? key, value);
  }
  const sort = query.get("sort")?.trim();
  if (sort && sort.split(",").every((part) => sorts.includes(part.trim().replace(/^-/, ""))))
    result.set("sort", sort);
  const { page, pageSize } = paging(query);
  result.set("page", String(page));
  result.set("pageSize", String(pageSize));
  return result;
}

// The Organiser area reads at most 20 pages of 100 events from #16.
export const maxEventPages = 20;

export function apiManagement(actor: Actor, lang: Lang = defaultLang): ManagementGateway {
  const t = management[lang];
  const admin = actor.role === "Admin";

  // #16 returns the Organiser's own events and the public events of others, ignoring `organiserId` (BR-15,
  // FR-AD-07), so the Organiser area keeps only its own events and pages them here.
  async function ownEvents(query: URLSearchParams): Promise<Page<Event>> {
    if (actor.id === undefined) throw new ManagementError(403, t.noEventAccess);
    const filters = listQuery(query, ["categoryId", "status", "from", "to"], sortFields.events);
    const read = (page: number) => {
      const pageQuery = new URLSearchParams(filters);
      pageQuery.set("page", String(page));
      pageQuery.set("pageSize", "100");
      return api<ApiPage<EventListItemDto>>("/events", { query: pageQuery });
    };
    const first = await read(1);
    if (first.totalPages > maxEventPages) {
      throw new ManagementError(422, t.tooManyEvents, {}, "TOO_MANY_RESULTS");
    }
    const rest = await Promise.all(
      Array.from({ length: Math.max(0, first.totalPages - 1) }, (_, index) => read(index + 2)),
    );
    const items = [first, ...rest]
      .flatMap((result) => result.items)
      .filter((item) => item.organiserId === actor.id)
      .map(eventFromList);
    const { page, pageSize } = paging(query);
    return {
      items: items.slice((page - 1) * pageSize, page * pageSize),
      total: items.length,
      page,
      pageSize,
    };
  }

  async function execute(command: Command): Promise<ExecuteResult> {
    switch (command.kind) {
      case "createOrganiser": {
        const { email, password, fullName, phone, organization } = command.input;
        const created = await api<UserDto>("/users/organisers", {
          method: "POST",
          json: { email, password, fullName, phone: orNull(phone), organization },
        });
        return { id: created.id };
      }
      case "saveCategory": {
        const json = { name: command.input.name, description: orNull(command.input.description) };
        const saved = await api<CategoryDto>(
          command.id === undefined ? "/categories" : `/categories/${command.id}`,
          {
            method: command.id === undefined ? "POST" : "PUT",
            json,
          },
        );
        return { id: saved.id };
      }
      case "saveVenue": {
        const saved = await api<Venue>(
          command.id === undefined ? "/venues" : `/venues/${command.id}`,
          {
            method: command.id === undefined ? "POST" : "PUT",
            json: command.input,
          },
        );
        return { id: saved.id };
      }
      case "deleteCategory":
        await api(`/categories/${command.id}`, { method: "DELETE" });
        return {};
      case "deleteVenue":
        await api(`/venues/${command.id}`, { method: "DELETE" });
        return {};
      case "deleteEvent":
        await api(`/events/${command.id}`, { method: "DELETE" });
        return {};
      case "saveEvent": {
        const input = command.input;
        // Empty date fields are sent as null so the API reports them as required fields.
        const json = {
          name: input.name,
          description: orNull(input.description),
          categoryId: input.categoryId,
          startAt: input.startAt || null,
          endAt: input.endAt || null,
          registrationDeadline: input.registrationDeadline || null,
          // FR-OR-01: only Admin changes the Organiser; the API ignores it from an Organiser.
          ...(admin ? { organiserId: input.organiserId } : {}),
        };
        const saved = await api<EventDetailDto>(
          command.id === undefined ? "/events" : `/events/${command.id}`,
          {
            method: command.id === undefined ? "POST" : "PUT",
            json,
          },
        );
        return { id: saved.id };
      }
      case "transition":
        await api(`/events/${command.id}/status`, {
          method: "POST",
          json: { toStatus: command.status, note: orNull(command.note) },
        });
        return {};
      case "saveSession": {
        const json = {
          ...command.input,
          startAt: command.input.startAt || null,
          endAt: command.input.endAt || null,
        };
        const saved = await api<SessionDto>(
          command.id === undefined
            ? `/events/${command.eventId}/sessions`
            : `/sessions/${command.id}`,
          { method: command.id === undefined ? "POST" : "PUT", json },
        );
        return { id: saved.id };
      }
      case "deleteSession":
        await api(`/sessions/${command.id}`, { method: "DELETE" });
        return {};
      case "assign": {
        // FR-OR-04/05: assigning by email; a new account is created inactive and returns its activation code once (BR-08).
        const { email, fullName, phone, organization } = command.input;
        const path =
          command.sessionId === undefined
            ? `/events/${command.eventId}/staff`
            : `/sessions/${command.sessionId}/speakers`;
        const result = await api<AssignResultDto>(path, {
          method: "POST",
          json: {
            email,
            fullName: orNull(fullName),
            phone: orNull(phone),
            organization: orNull(organization),
          },
        });
        return {
          id: result.userId,
          accountCreated: result.accountCreated,
          activationCode: result.activationCode,
          isActivated: result.isActivated,
        };
      }
      case "unassign": {
        const path =
          command.sessionId === undefined
            ? `/events/${command.eventId}/staff/${command.id}`
            : `/sessions/${command.sessionId}/speakers/${command.id}`;
        await api(path, { method: "DELETE" });
        return {};
      }
    }
  }

  return {
    async listEvents(query) {
      if (!admin) return ownEvents(query);
      const result = await api<ApiPage<EventListItemDto>>("/events", {
        query: listQuery(
          query,
          ["categoryId", "organiserId", "status", "from", "to"],
          sortFields.events,
        ),
      });
      return toPage(result, eventFromList);
    },
    async listUsers(query) {
      return toPage(
        await api<ApiPage<UserDto>>("/users", {
          query: listQuery(query, ["role"], sortFields.users),
        }),
        userFrom,
      );
    },
    async listCategories() {
      const items = await api<CategoryDto[]>("/categories");
      return items.map((item): Category => ({ ...item, description: orEmpty(item.description) }));
    },
    async listVenues(query) {
      return toPage(
        await api<ApiPage<Venue>>("/venues", {
          query: listQuery(query, ["capacityMin"], sortFields.venues, {
            capacityMin: "minCapacity",
          }),
        }),
      );
    },
    async organiserOptions() {
      // #6 is Admin-only; an Organiser only ever picks itself.
      if (!admin) {
        return actor.id === undefined
          ? []
          : [
              {
                id: actor.id,
                email: actor.email,
                fullName: actor.fullName,
                role: "Organiser" as const,
                createdAt: "",
              },
            ];
      }
      const items = await api<OrganiserOptionDto[]>("/users/organisers/options");
      return items.map((item): User => ({
        id: item.id,
        email: "",
        fullName: item.fullName,
        role: "Organiser",
        organization: item.organization ?? undefined,
        createdAt: "",
      }));
    },
    async eventDetail(id) {
      const detail = await api<EventDetailDto>(`/events/${id}`);
      // #17 is public for published events; the management area is limited to the Organiser's own events.
      if (!admin && detail.organiser.id !== actor.id) {
        throw new ManagementError(403, t.noEventAccess);
      }
      const [history, staff, speakers] = await Promise.all([
        api<HistoryDto[]>(`/events/${id}/status-history`),
        api<PersonDto[]>(`/events/${id}/staff`),
        Promise.all(
          detail.sessions.map((session) => api<PersonDto[]>(`/sessions/${session.id}/speakers`)),
        ),
      ]);
      return {
        event: eventFromDetail(detail),
        sessions: detail.sessions.map((session, index) =>
          sessionFrom(
            session,
            speakers[index].map((person) => personFrom(person, "Speaker")),
          ),
        ),
        staff: staff.map((person) => personFrom(person, "Staff")),
        history: history.map(changeFrom),
        transitions: nextStatuses[detail.status] ?? [],
      };
    },
    async assignedSessions() {
      const path =
        actor.role === "Staff"
          ? "/me/staff-sessions"
          : actor.role === "Speaker"
            ? "/me/speaker-sessions"
            : null;
      if (!path) return [];
      const items = await api<AssignedSessionDto[]>(path);
      return items.map((item): AssignedSession => ({
        id: item.sessionId,
        title: item.sessionTitle,
        startAt: item.startAt,
        endAt: item.endAt,
        eventName: item.eventName,
      }));
    },
    execute,
  };
}
