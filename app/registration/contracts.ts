import type { Lang } from "../i18n/lang";
import type { Page, Status } from "../management/contracts";

export const registrationStatuses = {
  Confirmed: "Đã xác nhận",
  Waitlisted: "Đang chờ",
  Cancelled: "Đã hủy",
  Attended: "Có mặt",
  Absent: "Vắng",
} as const;
export type RegistrationStatus = keyof typeof registrationStatuses;
// Language-aware labels. `registrationStatuses` stays Vietnamese for callers that are not translated yet.
export const registrationStatusLabels: Record<Lang, Record<RegistrationStatus, string>> = {
  vi: registrationStatuses,
  en: {
    Confirmed: "Confirmed",
    Waitlisted: "Waitlisted",
    Cancelled: "Cancelled",
    Attended: "Attended",
    Absent: "Absent",
  },
};
export type RegistrationSource = "Web" | "XmlImport";

// Events visible on the public pages (BR-15).
export const publicStatuses = ["Published", "RegistrationClosed", "Completed"] as const;
export type PublicStatus = (typeof publicStatuses)[number];

export type PublicEventSummary = {
  id: number;
  name: string;
  categoryName: string;
  organiserName: string;
  startAt: string;
  endAt: string;
  createdAt: string;
  status: PublicStatus;
  seatsLeft: number;
};

export type MyActiveRegistration = {
  id: number;
  code: string;
  status: RegistrationStatus;
  waitlistPosition?: number;
};

export type PublicSession = {
  id: number;
  title: string;
  startAt: string;
  endAt: string;
  venueName: string;
  speakers: { fullName: string; organization?: string }[];
  capacity: number;
  seatsLeft: number;
  waitlistCount: number;
  registrationOpen: boolean;
  closedReason?: string;
  myRegistration?: MyActiveRegistration;
};

export type PublicEventDetail = {
  event: {
    id: number;
    name: string;
    description: string;
    categoryName: string;
    organiserName: string;
    startAt: string;
    endAt: string;
    registrationDeadline: string;
    status: PublicStatus;
  };
  contact: { fullName: string; phone?: string; email: string };
  sessions: PublicSession[];
};

export type RegisterResult = {
  id: number;
  code: string;
  status: Extract<RegistrationStatus, "Confirmed" | "Waitlisted">;
  waitlistPosition?: number;
  sessionTitle: string;
};

export type MyRegistration = {
  id: number;
  code: string;
  status: RegistrationStatus;
  waitlistPosition?: number;
  registeredAt: string;
  eventId: number;
  eventName: string;
  eventStatus: Status;
  sessionId: number;
  sessionTitle: string;
  sessionStartAt: string;
  sessionEndAt: string;
  venueName: string;
  canCancel: boolean;
  canFeedback: boolean;
};

export type SessionRegistration = {
  id: number;
  code: string;
  fullName: string;
  email: string;
  status: RegistrationStatus;
  waitlistPosition?: number;
  registeredAt: string;
  checkInAt: string | null;
};

export type RegistrationChange = {
  from: RegistrationStatus | null;
  to: RegistrationStatus;
  at: string;
  by: string;
  note: string;
};

export type RegistrationDetail = SessionRegistration & {
  source: RegistrationSource;
  phone?: string;
  session: { id: number; title: string; startAt: string; endAt: string; venueName: string };
  event: { id: number; name: string };
  history: RegistrationChange[];
};

export interface RegistrationGateway {
  listPublicEvents(query: URLSearchParams): Promise<Page<PublicEventSummary>>;
  // Active categories for the public filter (FR-AD-04: reading categories is public).
  publicCategories(): Promise<{ id: number; name: string }[]>;
  publicEvent(id: number): Promise<PublicEventDetail>;
  register(sessionId: number): Promise<RegisterResult>;
  myRegistrations(query: URLSearchParams): Promise<MyRegistration[]>;
  cancel(registrationId: number): Promise<void>;
  registration(id: number): Promise<RegistrationDetail>;
  sessionRegistrations(
    sessionId: number,
    query: URLSearchParams,
  ): Promise<Page<SessionRegistration>>;
  waitlist(sessionId: number): Promise<SessionRegistration[]>;
}
