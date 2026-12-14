import type { Page, Status } from "../management/contracts";
import type { RegistrationStatus } from "../registration/contracts";

export const reportStatuses = [
  "Confirmed",
  "Waitlisted",
  "Attended",
  "Absent",
  "Cancelled",
] as const;
export type Counts = Record<RegistrationStatus, number> & { total: number };
export type ReportFilter = {
  from: string;
  to: string;
  groupBy: "category" | "event" | "session";
  eventId?: number;
  categoryId?: number;
  sessionId?: number;
};
export type Option = { id: number; label: string };
export type ReportGroup = Counts & Option;
export type Report = {
  totals: Counts;
  eventCount: number;
  sessionCount: number;
  groups: ReportGroup[];
  trend: { day: string; total: number }[];
};
// The mock also keeps the per-status totals its tests check; the API adapter takes them from `kpis`.
export type MockReport = Report & { totals: Counts };
export type ReportDetail = {
  group: ReportGroup;
  status: RegistrationStatus | "total";
  page: Page<{
    id: number;
    code: string;
    fullName: string;
    registeredAt: string;
    status: RegistrationStatus;
  }>;
};
export type Download = { name: string; type: string; body: string };
export type XmlIssue = { line: number; column: number; field: string; message: string };
export type XmlResult =
  | { stage: "Schema" | "Business"; errors: XmlIssue[] }
  | { imported: number; createdAccounts: number };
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
  ): Promise<ReportDetail>;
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
