import { ManagementError } from "../management/contracts";
import { categories, events, mockDirectory, page, sessions } from "../management/mock.server";
import { registrations } from "../registration/store.server";
import { registrationStatuses } from "../registration/contracts";
import {
  reportStatuses,
  type Counts,
  type Report,
  type ReportFilter,
  type ReportGroup,
} from "./contracts";

export const vnDay = (time: number) => new Date(time + 25_200_000).toISOString().slice(0, 10);
const empty = (): Counts => ({
  total: 0,
  Confirmed: 0,
  Waitlisted: 0,
  Attended: 0,
  Absent: 0,
  Cancelled: 0,
});
export const xmlEscape = (value: string | number) =>
  String(value).replace(
    /[<>&"']/g,
    (char) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" })[char]!,
  );

export function parseReportFilter(
  query: URLSearchParams,
  eventId?: number,
  now = Date.now(),
): ReportFilter {
  const from = query.get("from") || vnDay(now - 89 * 86_400_000);
  const to = query.get("to") || vnDay(now);
  const valid = (day: string) =>
    /^\d{4}-\d{2}-\d{2}$/.test(day) &&
    Number.isFinite(Date.parse(day)) &&
    new Date(day).toISOString().startsWith(day);
  if (!valid(from) || !valid(to) || from > to)
    throw new ManagementError(
      400,
      "Khoảng ngày không hợp lệ. Ngày bắt đầu phải trước hoặc bằng ngày kết thúc.",
      { from: "Kiểm tra lại khoảng ngày." },
    );
  const groupBy = query.get("groupBy") || (eventId ? "session" : "category");
  if (groupBy !== "category" && groupBy !== "event" && groupBy !== "session")
    throw new ManagementError(400, "Cách nhóm không hợp lệ.");
  function optionalId(key: string) {
    const raw = query.get(key);
    if (!raw) return undefined;
    const id = Number(raw);
    if (!Number.isSafeInteger(id) || id < 1) throw new ManagementError(400, "Bộ lọc không hợp lệ.");
    return id;
  }
  return {
    from,
    to,
    groupBy,
    eventId,
    categoryId: eventId ? undefined : optionalId("categoryId"),
    sessionId: eventId ? optionalId("sessionId") : undefined,
  };
}

function snapshot(filter: ReportFilter) {
  const scopedEvents = events.filter(
    (event) =>
      event.status !== "Draft" &&
      event.status !== "Cancelled" &&
      (!filter.eventId || event.id === filter.eventId) &&
      (!filter.categoryId || event.categoryId === filter.categoryId),
  );
  const eventMap = new Map(scopedEvents.map((event) => [event.id, event]));
  const scopedSessions = sessions.filter((session) => {
    const day = vnDay(Date.parse(session.startAt));
    return (
      eventMap.has(session.eventId) &&
      (!filter.sessionId || session.id === filter.sessionId) &&
      day >= filter.from &&
      day <= filter.to
    );
  });
  const scopedIds = new Map(scopedSessions.map((session) => [session.id, session]));
  const categoriesById = new Map(categories.map((category) => [category.id, category.name]));
  const grouped = new Map<number, ReportGroup>();
  const trend = new Map<string, number>();
  const totals = empty();
  function groupFor(session: (typeof sessions)[number]) {
    const event = eventMap.get(session.eventId)!;
    if (filter.groupBy === "session") return { id: session.id, label: session.title };
    if (filter.groupBy === "event") return { id: event.id, label: event.name };
    return { id: event.categoryId, label: categoriesById.get(event.categoryId) ?? "—" };
  }
  const rows = registrations.flatMap((item) => {
    const session = scopedIds.get(item.sessionId);
    if (!session) return [];
    const group = groupFor(session);
    const row = grouped.get(group.id) ?? { ...group, ...empty() };
    row[item.status]++;
    row.total++;
    grouped.set(row.id, row);
    totals[item.status]++;
    totals.total++;
    const day = vnDay(Date.parse(item.registeredAt));
    trend.set(day, (trend.get(day) ?? 0) + 1);
    return [{ item, groupId: group.id }];
  });
  const report: Report = {
    totals,
    eventCount: new Set(scopedSessions.map((session) => session.eventId)).size,
    sessionCount: scopedSessions.length,
    groups: [...grouped.values()].sort(
      (a, b) => a.label.localeCompare(b.label, "vi") || a.id - b.id,
    ),
    trend: [...trend]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([day, total]) => ({ day, total })),
  };
  return { report, rows };
}

export const reportSummary = (filter: ReportFilter) => snapshot(filter).report;

export function reportDetail(
  filter: ReportFilter,
  groupId: number,
  status: string,
  query: URLSearchParams,
) {
  if (status !== "total" && !reportStatuses.some((value) => value === status))
    throw new ManagementError(400, "Trạng thái không hợp lệ.");
  const { report, rows } = snapshot(filter);
  const group = report.groups.find((item) => item.id === groupId);
  if (!group) throw new ManagementError(404, "Nhóm đã thay đổi. Hãy tải lại báo cáo.");
  const names = new Map(mockDirectory().map((user) => [user.id, user.fullName]));
  const items = rows
    .filter((row) => row.groupId === groupId && (status === "total" || row.item.status === status))
    .map(({ item }) => ({
      id: item.id,
      code: item.code,
      fullName: names.get(item.participantId) ?? "—",
      registeredAt: item.registeredAt,
      status: item.status,
    }))
    .sort((a, b) => b.registeredAt.localeCompare(a.registeredAt) || b.id - a.id);
  return {
    group,
    status: status as "total" | (typeof reportStatuses)[number],
    page: page(items, query),
  };
}

function csvCell(value: string | number) {
  const text = String(value);
  // Prevent spreadsheet formulas from running when a user-supplied name is opened in Excel.
  const safe = typeof value === "string" && /^[\s]*[=+\-@\t\r]/.test(text) ? "'" + text : text;
  return '"' + safe.replaceAll('"', '""') + '"';
}

export function reportExport(filter: ReportFilter, format: string) {
  if (format !== "csv" && format !== "xml")
    throw new ManagementError(400, "Định dạng báo cáo không hợp lệ.");
  const name = `sevent-report-${filter.from}-${filter.to}.${format}`;
  const groups = reportSummary(filter).groups;
  if (format === "csv") {
    const header = [
      "Nhóm",
      "Tổng lượt",
      ...reportStatuses.map((status) => registrationStatuses[status]),
    ];
    const rows = groups.map((row) => [
      row.label,
      row.total,
      ...reportStatuses.map((status) => row[status]),
    ]);
    return {
      name,
      type: "text/csv; charset=utf-8",
      body:
        "\uFEFF" + [header, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n",
    };
  }
  const rows = groups.map(
    (row) =>
      `  <group id="${row.id}"><name>${xmlEscape(row.label)}</name><total>${row.total}</total>${reportStatuses.map((status) => `<${status}>${row[status]}</${status}>`).join("")}</group>`,
  );
  return {
    name,
    type: "application/xml; charset=utf-8",
    body: ['<?xml version="1.0" encoding="UTF-8"?>', "<report>", ...rows, "</report>"].join("\n"),
  };
}
