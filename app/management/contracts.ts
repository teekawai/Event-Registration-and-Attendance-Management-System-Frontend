import type { Role } from "../auth/auth";
import type { Lang } from "../i18n/lang";

export const statuses = {
  Draft: "Bản nháp",
  Published: "Đã công bố",
  RegistrationClosed: "Đã đóng đăng ký",
  Completed: "Đã hoàn tất",
  Cancelled: "Đã hủy",
} as const;
export type Status = keyof typeof statuses;
// Language-aware labels. `statuses` stays Vietnamese for callers that are not translated yet.
export const statusLabels: Record<Lang, Record<Status, string>> = {
  vi: statuses,
  en: {
    Draft: "Draft",
    Published: "Published",
    RegistrationClosed: "Registration closed",
    Completed: "Completed",
    Cancelled: "Cancelled",
  },
};
// `role` is the role used in the current area. `roles` lists every role of the account (A1, FR-CM-05);
// mock records omit it and have exactly `role`.
export type Actor = { email: string; fullName: string; role: Role; roles?: Role[]; id?: number };
export type User = Actor & { id: number; phone?: string; organization?: string; createdAt: string; isActivated?: boolean };
export type Category = { id: number; name: string; description: string; eventCount: number };
export type Venue = { id: number; name: string; address: string; capacity: number };
export type EventInput = {
  name: string; description: string; categoryId: number; organiserId: number;
  startAt: string; endAt: string; registrationDeadline: string;
};
export type Event = EventInput & {
  id: number; categoryName: string; organiserName: string; status: Status; createdAt: string;
};
export type SessionInput = { title: string; venueId: number; startAt: string; endAt: string; capacity: number };
export type Session = SessionInput & {
  id: number; venueName: string; confirmed: number; waitlisted: number; attended: number; registrations: number; speakers: User[];
};
export type Change = { from: Status | null; to: Status; at: string; by: string; note: string };
export type EventDetail = { event: Event; sessions: Session[]; staff: User[]; history: Change[]; transitions: Status[] };
export type AssignedSession = Pick<Session, "id" | "title" | "startAt" | "endAt"> & { eventName: string };
export type AccountInput = { fullName: string; email: string; password: string; organization: string; phone: string };
export type Page<T> = { items: T[]; total: number; page: number; pageSize: number };
// `activationCode` is returned once when assigning a not yet activated account (FR-OR-04/05, BR-08);
// `isActivated = false` without a code means the code was not reissued (another organiser invited the person).
export type ExecuteResult = {
  id?: number;
  accountCreated?: boolean;
  activationCode?: string | null;
  isActivated?: boolean;
};

export type Command =
  | { kind: "createOrganiser"; input: AccountInput }
  | { kind: "saveCategory"; id?: number; input: Pick<Category, "name" | "description"> }
  | { kind: "saveVenue"; id?: number; input: Omit<Venue, "id"> }
  | { kind: "deleteCategory" | "deleteVenue" | "deleteEvent"; id: number }
  | { kind: "saveEvent"; id?: number; input: EventInput }
  | { kind: "transition"; id: number; status: Status; note: string }
  | { kind: "saveSession"; eventId: number; id?: number; input: SessionInput }
  | { kind: "deleteSession"; eventId: number; id: number }
  | { kind: "assign"; eventId: number; sessionId?: number; input: AccountInput }
  | { kind: "unassign"; eventId: number; sessionId?: number; id: number };

export interface ManagementGateway {
  listEvents(query: URLSearchParams): Promise<Page<Event>>;
  listUsers(query: URLSearchParams): Promise<Page<User>>;
  listCategories(): Promise<Category[]>;
  listVenues(query: URLSearchParams): Promise<Page<Venue>>;
  organiserOptions(): Promise<User[]>;
  eventDetail(id: number): Promise<EventDetail>;
  assignedSessions(): Promise<AssignedSession[]>;
  execute(command: Command): Promise<ExecuteResult>;
}

// ProblemDetails body returned by the API (api-contract.md mục 1.4). `XML_INVALID` adds `stage` and `xmlErrors`.
export type Problem = {
  status?: number;
  title?: string;
  detail?: string;
  code?: string;
  errors?: Record<string, string[]> | null;
  traceId?: string;
  stage?: "Schema" | "Business";
  xmlErrors?: { line: number; column: number; row: number; field: string | null; message: string }[];
};

export class ManagementError extends Error {
  // `code` carries the machine-readable API error code, e.g. ALREADY_REGISTERED; `problem` keeps the API body.
  constructor(
    public status: number, message: string, public fields: Record<string, string> = {}, public code?: string,
    public problem?: Problem,
  ) {
    super(message);
  }
}

export function localDateTime(utc: string) {
  return utc ? new Date(Date.parse(utc) + 7 * 3_600_000).toISOString().slice(0, 19) : "";
}

export function displayDate(utc: string) {
  return new Intl.DateTimeFormat("vi-VN", {
    dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh",
  }).format(new Date(utc));
}
