import { api, apiFile, toPage, type ApiFile, type ApiPage } from "../api/client.server";
import { defaultLang, type Lang } from "../i18n/lang";
import reports from "../i18n/messages/reports";
import xml from "../i18n/messages/xml";
import { ManagementError, type Actor } from "../management/contracts";
import type { RegistrationStatus } from "../registration/contracts";
import {
  maxXmlBytes,
  reportQuery,
  reportStatuses,
  type ActivationCode,
  type Download,
  type Kpis,
  type ReportFilter,
  type ReportGroup,
  type ReportingGateway,
  type XmlResult,
} from "./contracts";
import { schemaError } from "./xml-schema.server";

// #53 `rows` (report-spec.md mục 4.1).
type ApiRow = {
  groupId: number;
  groupName: string;
  confirmed: number;
  waitlisted: number;
  cancelled: number;
  attended: number;
  absent: number;
  capacity: number;
  totalRegistrations: number;
  attendanceRate: number | null;
  cancellationRate: number | null;
  fillRate: number | null;
  averageRating: number | null;
  certificatesIssued: number | null;
};
type ApiDetail = {
  id: number;
  code: string;
  status: RegistrationStatus;
  registeredAt: string;
  participantName: string;
};
type ApiImport = { imported: number; createdAccounts: number; activationCodes: ActivationCode[] };

// BE hashes every new activation code with BCrypt (BR-08), so a large file can outlast the 10 s default.
const importTimeoutMs = 120_000;

const download = ({ body, type, name }: ApiFile): Download => ({ body, type, name });

function group(row: ApiRow): ReportGroup {
  return {
    id: row.groupId,
    label: row.groupName,
    total: row.totalRegistrations,
    Confirmed: row.confirmed,
    Waitlisted: row.waitlisted,
    Cancelled: row.cancelled,
    Attended: row.attended,
    Absent: row.absent,
    capacity: row.capacity,
    attendanceRate: row.attendanceRate,
    cancellationRate: row.cancellationRate,
    fillRate: row.fillRate,
    averageRating: row.averageRating,
    certificatesIssued: row.certificatesIssued,
  };
}

// The API checks roles and ownership (report-spec.md mục 2, BR-04); the adapter maps data and errors.
// `lang` only picks the wording of FE-authored messages; Backend errors are translated by `client.server.ts`.
export function apiReporting(_actor: Actor, lang: Lang = defaultLang): ReportingGateway {
  return {
    async report(filter) {
      const query = reportQuery(filter);
      const [summary, trend] = await Promise.all([
        api<{ kpis: Kpis; rows: ApiRow[] }>("/reports/summary", { query }),
        api<{ date: string; count: number }[]>("/reports/trend", { query }),
      ]);
      const groups = summary.rows.map(group);
      return {
        kpis: summary.kpis,
        groups,
        trend: trend.map((point) => ({ day: point.date, total: point.count })),
      };
    },
    // #55: without `status` the API counts every status except Cancelled, like the total cell.
    async details(filter: ReportFilter, groupId, status, query) {
      if (status !== "total" && !reportStatuses.some((value) => value === status))
        throw new ManagementError(400, reports[lang].invalidStatus);
      const params = reportQuery(filter);
      params.set("groupId", String(groupId));
      if (status !== "total") params.set("status", status);
      params.set("page", query.get("page") || "1");
      const result = await api<ApiPage<ApiDetail>>("/reports/details", { query: params });
      return {
        status: status as RegistrationStatus | "total",
        page: toPage(result, (item) => ({
          id: item.id,
          code: item.code,
          fullName: item.participantName,
          registeredAt: item.registeredAt,
          status: item.status,
        })),
      };
    },
    async exportReport(filter, format) {
      const query = reportQuery(filter);
      query.set("format", format);
      return download(await apiFile("/reports/export", { query }));
    },
    async exportRegistrations(eventId) {
      return download(await apiFile(`/events/${eventId}/registrations/export`));
    },
    async schema() {
      return download(await apiFile("/xml/registrations.xsd"));
    },
    // #51: the file is forwarded as is; the API validates XSD and business rules (BR-52…56).
    async importRegistrations(eventId, file): Promise<XmlResult> {
      // Oversized or missing files are the documented `Schema` error with `line = 0` (BR-56, FR-OR-14 2a).
      if (!file || file.size === 0 || file.size > maxXmlBytes)
        return schemaError(xml[lang].chooseXml);
      const form = new FormData();
      form.append("file", file, file.name);
      try {
        const result = await api<ApiImport>(`/events/${eventId}/registrations/import`, {
          form,
          timeoutMs: importTimeoutMs,
        });
        return {
          imported: result.imported,
          createdAccounts: result.createdAccounts,
          activationCodes: result.activationCodes ?? [],
        };
      } catch (error) {
        if (!(error instanceof ManagementError)) throw error;
        if (error.code === "XML_INVALID") {
          const issues = error.problem?.xmlErrors?.map((item) => ({
            line: item.line,
            column: item.column,
            row: item.row,
            field: item.field ?? "file",
            message: item.message,
          }));
          return {
            stage: error.problem?.stage ?? "Schema",
            errors: issues?.length
              ? issues
              : Object.entries(error.fields).map(([field, message]) => ({
                  line: 0,
                  column: 0,
                  field,
                  message,
                })),
          };
        }
        if (error.code === "VALIDATION_FAILED" && error.fields.file)
          return schemaError(error.fields.file);
        throw error;
      }
    },
  };
}
