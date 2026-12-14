import { api, toPage, type ApiPage } from "../api/client.server";
import type { Status } from "../management/contracts";
import type { EligibilityRow, FeedbackEntry, OutcomesGateway } from "./contracts";

// #45 GET /sessions/{id}/feedbacks (FR-OR-15, FR-SP-03).
type FeedbacksDto = ApiPage<{
  id: number;
  rating: number;
  comment: string | null;
  participantName: string | null;
  createdAt: string;
}> & { sessionId: number; averageRating: number | null; feedbackCount: number };
// #46 GET /events/{id}/certificates/eligibility (FR-OR-10).
type EligibilityDto = ApiPage<{
  participantId: number;
  fullName: string;
  email: string;
  attendedSessions: number;
  eligible: boolean;
  certificateId: number | null;
  issuedAt: string | null;
}> & { eventId: number; eventStatus: Status; eligibleCount: number; issuedCount: number };
// #48 GET /me/certificates and #49 GET /certificates/{id} (FR-PA-08).
type MyCertificateDto = {
  id: number;
  number: string;
  eventId: number;
  eventName: string;
  organization: string;
  issuedAt: string;
};
type CertificateDto = MyCertificateDto & {
  participantName: string;
  eventStartAt: string;
  eventEndAt: string;
};

// Values the API would reject with 400 are dropped, so the default applies (api-contract.md mục 1.5):
// `rating` is 1–5 (FR-OR-15), `eligible` is true or false (FR-OR-10), `q` is at most 200 characters,
// `sort` is one allowed field with an optional leading `-`, `page` ≥ 1 and `pageSize` 1–100.
const validators: Record<string, (value: string) => string | undefined> = {
  rating: (value) => (/^[1-5]$/.test(value) ? value : undefined),
  eligible: (value) => (value === "true" || value === "false" ? value : undefined),
  q: (value) => value.slice(0, 200),
};

function pick(query: URLSearchParams, filters: string[], sorts: string[]) {
  const params = new URLSearchParams();
  for (const key of filters) {
    const raw = query.get(key)?.trim();
    const value = raw ? validators[key](raw) : undefined;
    if (value) params.set(key, value);
  }
  const sort = query.get("sort");
  if (sort && sorts.includes(sort.replace(/^-/, ""))) params.set("sort", sort);
  for (const key of ["page", "pageSize"]) {
    const value = Number(query.get(key));
    if (Number.isInteger(value) && value >= 1) params.set(key, String(Math.min(value, 100)));
  }
  return params;
}

export function apiOutcomes(): OutcomesGateway {
  return {
    async sendFeedback(registrationId, rating, comment) {
      // BR-31/32: the API checks ownership, Attended, a single feedback and the limits.
      const text = comment.trim();
      await api(`/registrations/${registrationId}/feedback`, {
        method: "POST",
        json: { rating: Number.isInteger(rating) ? rating : null, comment: text || null },
      });
    },
    async feedback(sessionId, query) {
      const dto = await api<FeedbacksDto>(`/sessions/${sessionId}/feedbacks`, {
        query: pick(query, ["rating"], ["createdAt", "rating"]),
      });
      return {
        // Average and count cover the whole session, not the filter (FR-OR-15).
        averageRating: dto.averageRating,
        totalFeedback: dto.feedbackCount,
        page: toPage(dto, (item): FeedbackEntry => ({
          id: item.id,
          rating: item.rating,
          comment: item.comment ?? "",
          createdAt: item.createdAt,
          // null for Speakers (FR-SP-03).
          participantName: item.participantName,
        })),
      };
    },
    async eligibility(eventId, query) {
      const dto = await api<EligibilityDto>(`/events/${eventId}/certificates/eligibility`, {
        query: pick(query, ["eligible", "q"], ["fullName"]),
      });
      return {
        completed: dto.eventStatus === "Completed",
        eligibleCount: dto.eligibleCount,
        issuedCount: dto.issuedCount,
        rows: toPage(dto, (item): EligibilityRow => ({
          participantId: item.participantId,
          fullName: item.fullName,
          email: item.email,
          attended: item.attendedSessions,
          totalSessions: null,
          // BR-34 is evaluated by the API; the screen only reads the flag.
          eligible: item.eligible,
          certificateId: item.certificateId,
        })),
      };
    },
    issue: (eventId) =>
      api<{ issued: number }>(`/events/${eventId}/certificates/issue`, { method: "POST" }),
    async myCertificates() {
      const items = await api<MyCertificateDto[]>("/me/certificates");
      return items.map(({ id, number, eventName, issuedAt }) => ({
        id,
        number,
        eventName,
        issuedAt,
      }));
    },
    async certificate(id) {
      const dto = await api<CertificateDto>(`/certificates/${id}`);
      return {
        id: dto.id,
        number: dto.number,
        eventName: dto.eventName,
        issuedAt: dto.issuedAt,
        fullName: dto.participantName,
        organisation: dto.organization,
        startAt: dto.eventStartAt,
        endAt: dto.eventEndAt,
      };
    },
  };
}
