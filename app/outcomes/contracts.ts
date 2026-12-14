import type { Page } from "../management/contracts";

export type FeedbackEntry = {
  id: number;
  rating: number;
  comment: string;
  createdAt: string;
  participantName: string | null;
};
export type FeedbackList = {
  averageRating: number | null;
  totalFeedback: number;
  page: Page<FeedbackEntry>;
};
export type EligibilityRow = {
  participantId: number;
  fullName: string;
  email: string;
  attended: number;
  // #46 only returns the attended count (FR-OR-10); the mock also knows the total.
  totalSessions: number | null;
  eligible: boolean;
  certificateId: number | null;
};
export type Eligibility = {
  completed: boolean;
  eligibleCount: number;
  issuedCount: number;
  rows: Page<EligibilityRow>;
};
export type Certificate = { id: number; number: string; eventName: string; issuedAt: string };
export type CertificateDetail = Certificate & {
  fullName: string;
  organisation: string;
  startAt: string;
  endAt: string;
};

export interface OutcomesGateway {
  sendFeedback(registrationId: number, rating: number, comment: string): Promise<void>;
  feedback(sessionId: number, query: URLSearchParams): Promise<FeedbackList>;
  eligibility(eventId: number, query: URLSearchParams): Promise<Eligibility>;
  issue(eventId: number): Promise<{ issued: number }>;
  myCertificates(): Promise<Certificate[]>;
  certificate(id: number): Promise<CertificateDetail>;
}

export const commentLimit = 1000;
