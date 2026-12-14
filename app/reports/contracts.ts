import type { Page, Status } from "../management/contracts";
import type { RegistrationStatus } from "../registration/contracts";

export const reportStatuses = [
  "Confirmed",
  "Waitlisted",
  "Attended",
  "Absent",
  "Cancelled",
] as const;
// `total` is "Tổng lượt đăng ký" = every status except Cancelled (report-spec.md mục 3).
export type Counts = Record<RegistrationStatus, number> & { total: number };
// Rates are decimals 0–1, `null` when the denominator is 0 (report-spec.md mục 3).
export type Rates = {
  attendanceRate: number | null;
  cancellationRate: number | null;
  fillRate: number | null;
  averageRating: number | null;
};
// The eight KPIs of FR-AD-08 (#53 `kpis`).
export type Kpis = Rates & {
  totalRegistrations: number;
  waitlisted: number;
  absent: number;
  certificatesIssued: number;
};
export type ReportFilter = {
  from: string;
  to: string;
  groupBy: "category" | "event" | "session";
  eventId?: number;
  categoryId?: number;
  sessionId?: number;
};
export type Option = { id: number; label: string };
// One row of #53 `rows`; `certificatesIssued` is `null` when grouped by session (report-spec.md mục 4.1).
export type ReportGroup = Counts &
  Option &
  Rates & { capacity: number; certificatesIssued: number | null };
export type Report = {
  kpis: Kpis;
  groups: ReportGroup[];
  trend: { day: string; total: number }[];
};
// The mock also keeps the per-status totals its tests check; the API adapter takes them from `kpis`.
export type MockReport = Report & { totals: Counts };
export type DetailRows = {
  status: RegistrationStatus | "total";
  page: Page<{
    id: number;
    code: string;
    fullName: string;
    registeredAt: string;
    status: RegistrationStatus;
  }>;
};
export type ReportDetail = DetailRows & { group: Option };
// Files from the API keep their bytes (api-contract.md #50, #52, #56).
export type Download = { name: string; type: string; body: string | Uint8Array };
export type XmlIssue = {
  line: number;
  column: number;
  row?: number;
  field: string;
  message: string;
};
// Accounts created by an import are inactive; their codes are returned once (FR-OR-14, BR-08).
export type ActivationCode = { email: string; activationCode: string };
export type XmlResult =
  | { stage: "Schema" | "Business"; errors: XmlIssue[] }
  | { imported: number; createdAccounts: number; activationCodes?: ActivationCode[] };
export const maxXmlBytes = 2 * 1024 * 1024;
export const maxXmlRows = 2000;
export const canImportXml = (status: Status) =>
  status === "Published" || status === "RegistrationClosed";

export interface ReportingGateway {
  report(filter: ReportFilter): Promise<Report>;
  details(
    filter: ReportFilter,
    groupId: number,
    status: string,
    query: URLSearchParams,
  ): Promise<DetailRows>;
  exportReport(filter: ReportFilter, format: string): Promise<Download>;
  exportRegistrations(eventId: number): Promise<Download>;
  schema(): Promise<Download>;
  importRegistrations(eventId: number, file: File | null): Promise<XmlResult>;
}

export function reportQuery(filter: ReportFilter) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(filter))
    if (value !== undefined) query.set(key, String(value));
  return query;
}
