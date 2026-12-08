import { randomInt } from "node:crypto";
import type { RegistrationChange, RegistrationSource, RegistrationStatus } from "./contracts";

// In-memory registration records shared by the management and registration mocks.
// Rules that the backend owns (counting, waitlist order, promotion) live here only.
export type StoredRegistration = {
  id: number;
  code: string;
  sessionId: number;
  participantId: number;
  status: RegistrationStatus;
  source: RegistrationSource;
  registeredAt: string;
  checkInAt?: string;
  history: RegistrationChange[];
};

export const systemActor = "Hệ thống";
export const promotedNote = "Tự động xác nhận từ danh sách chờ";
export const registrations: StoredRegistration[] = [];

let nextRegistrationId = 1;
// Registration codes skip look-alike characters (0/O, 1/I) so Staff can read them aloud.
const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function newCode() {
  for (;;) {
    const code = Array.from({ length: 8 }, () => alphabet[randomInt(alphabet.length)]).join("");
    if (!registrations.some((item) => item.code === code)) return code;
  }
}

export function createRegistration(input: {
  sessionId: number;
  participantId: number;
  status: RegistrationStatus;
  by: string;
  registeredAt?: string;
  code?: string;
  source?: RegistrationSource;
}) {
  const registeredAt = input.registeredAt ?? new Date().toISOString();
  const registration: StoredRegistration = {
    id: nextRegistrationId++,
    code: input.code ?? newCode(),
    sessionId: input.sessionId,
    participantId: input.participantId,
    status: input.status,
    source: input.source ?? "Web",
    registeredAt,
    history: [{ from: null, to: input.status, at: registeredAt, by: input.by, note: "" }],
  };
  registrations.push(registration);
  return registration;
}

export function changeStatus(
  registration: StoredRegistration,
  to: RegistrationStatus,
  by: string,
  note = "",
  at = new Date().toISOString(),
) {
  registration.history.unshift({ from: registration.status, to, at, by, note });
  registration.status = to;
}

export function sessionCounts(sessionId: number) {
  const items = registrations.filter((item) => item.sessionId === sessionId);
  const count = (status: RegistrationStatus) =>
    items.filter((item) => item.status === status).length;
  return {
    confirmed: count("Confirmed"),
    waitlisted: count("Waitlisted"),
    attended: count("Attended"),
    registrations: items.length,
  };
}

export function waitlistOf(sessionId: number) {
  return registrations
    .filter((item) => item.sessionId === sessionId && item.status === "Waitlisted")
    .sort((a, b) => a.registeredAt.localeCompare(b.registeredAt) || a.id - b.id);
}

// Waitlist positions are computed on read (BR-24), never stored.
export function waitlistPosition(registration: StoredRegistration) {
  if (registration.status !== "Waitlisted") return undefined;
  return waitlistOf(registration.sessionId).indexOf(registration) + 1;
}

// Moves waitlisted registrations up, in order, while the session has seats (BR-23).
export function promoteWaitlist(sessionId: number, capacity: number, at?: string) {
  const { confirmed, attended } = sessionCounts(sessionId);
  let taken = confirmed + attended;
  let promoted = 0;
  for (const registration of waitlistOf(sessionId)) {
    if (taken >= capacity) break;
    changeStatus(registration, "Confirmed", systemActor, promotedNote, at);
    taken++;
    promoted++;
  }
  return promoted;
}

// Cancelling an event cancels every active place in its sessions (BR-16).
export function cancelSessionRegistrations(sessionIds: number[], by: string, note: string) {
  for (const registration of registrations) {
    if (
      sessionIds.includes(registration.sessionId) &&
      (registration.status === "Confirmed" || registration.status === "Waitlisted")
    ) {
      changeStatus(registration, "Cancelled", by, note);
    }
  }
}
