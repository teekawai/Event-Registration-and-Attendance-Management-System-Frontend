import { defaultLang, type Lang } from "../i18n/lang";
import reports from "../i18n/messages/reports";
import { ManagementError } from "../management/contracts";
import { categories, events, mockDirectory, page, sessions } from "../management/mock.server";
import { feedbackRecords } from "../outcomes/feedback-store.server";
import { registrations } from "../registration/store.server";
import {
  reportStatuses,
  type Counts,
  type Option,
  type MockReport,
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
  lang: Lang = defaultLang,
): ReportFilter {
  const t = reports[lang];
  const from = query.get("from") || vnDay(now - 89 * 86_400_000);
  const to = query.get("to") || vnDay(now);
  const valid = (day: string) =>
    /^\d{4}-\d{2}-\d{2}$/.test(day) &&
    Number.isFinite(Date.parse(day)) &&
    new Date(day).toISOString().startsWith(day);
  if (!valid(from) || !valid(to) || from > to)
    throw new ManagementError(400, t.invalidRange, { from: t.checkRange });
  const groupBy = query.get("groupBy") || (eventId ? "session" : "category");
  if (groupBy !== "category" && groupBy !== "event" && groupBy !== "session")
    throw new ManagementError(400, t.invalidGroupBy);
  function optionalId(key: string) {
    const raw = query.get(key);
    if (!raw) return undefined;
    const id = Number(raw);
    if (!Number.isSafeInteger(id) || id < 1) throw new ManagementError(400, t.invalidFilter);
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

// Rates are rounded to 4 decimals and ratings to 2, away from zero (report-spec.md mục 3).
const round = (value: number, digits: number) =>
  Math.sign(value) * (Math.round(Math.abs(value) * 10 ** digits) / 10 ** digits);
const ratio = (top: number, bottom: number) => (bottom ? round(top / bottom, 4) : null);
const average = (ratings: number[]) =>
  ratings.length ? round(ratings.reduce((sum, value) => sum + value, 0) / ratings.length, 2) : null;

function rates(counts: Counts, capacity: number, ratings: number[]) {
  const all = counts.total + counts.Cancelled;
  return {
    attendanceRate: ratio(counts.Attended, counts.Attended + counts.Absent),
    cancellationRate: ratio(counts.Cancelled, all),
    fillRate: ratio(counts.Confirmed + counts.Attended + counts.Absent, capacity),
    averageRating: average(ratings),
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
  type Bucket = Option & {
    counts: Counts;
    capacity: number;
    ratings: number[];
    startAt?: string;
  };
  const grouped = new Map<number, Bucket>();
  const trend = new Map<string, number>();
  const totals = empty();
  const ratings: number[] = [];
  function groupFor(session: (typeof sessions)[number]) {
    const event = eventMap.get(session.eventId)!;
    const group =
      filter.groupBy === "session"
        ? { id: session.id, label: session.title, startAt: session.startAt }
        : filter.groupBy === "event"
          ? { id: event.id, label: event.name }
          : { id: event.categoryId, label: categoriesById.get(event.categoryId) ?? "—" };
    const bucket = grouped.get(group.id) ?? { ...group, counts: empty(), capacity: 0, ratings: [] };
    grouped.set(group.id, bucket);
    return bucket;
  }
  // Sessions without registrations still create a row and add their capacity (report-spec.md mục 4.1).
  for (const session of scopedSessions) groupFor(session).capacity += session.capacity;
  let capacity = 0;
  for (const session of scopedSessions) capacity += session.capacity;
  const rows = registrations.flatMap((item) => {
    const session = scopedIds.get(item.sessionId);
    if (!session) return [];
    const bucket = groupFor(session);
    for (const counts of [bucket.counts, totals]) {
      counts[item.status]++;
      if (item.status !== "Cancelled") counts.total++;
    }
    const rating = feedbackRecords.get(item.id)?.rating;
    if (rating !== undefined) {
      bucket.ratings.push(rating);
      ratings.push(rating);
    }
    // The trend counts every registration, cancelled ones included (report-spec.md mục 4.2).
    const day = vnDay(Date.parse(item.registeredAt));
    trend.set(day, (trend.get(day) ?? 0) + 1);
    return [{ item, groupId: bucket.id }];
  });
  // The mock keeps no certificate store for reports, so it reports 0 (session rows: null).
  // Rows follow `groupName` A→Z, sessions follow `startAt` ascending (report-spec.md mục 4.1).
  const groups: ReportGroup[] = [...grouped.values()]
    .sort(
      filter.groupBy === "session"
        ? (a, b) => Date.parse(a.startAt ?? "") - Date.parse(b.startAt ?? "") || a.id - b.id
        : (a, b) => a.label.localeCompare(b.label, "vi") || a.id - b.id,
    )
    .map(
      ({
        counts,
        capacity: groupCapacity,
        ratings: groupRatings,
        startAt: _startAt,
        ...group
      }) => ({
        ...group,
        ...counts,
        capacity: groupCapacity,
        ...rates(counts, groupCapacity, groupRatings),
        certificatesIssued: filter.groupBy === "session" ? null : 0,
      }),
    );
  const report: MockReport = {
    kpis: {
      totalRegistrations: totals.total,
      waitlisted: totals.Waitlisted,
      absent: totals.Absent,
      certificatesIssued: 0,
      ...rates(totals, capacity, ratings),
    },
    totals,
    groups,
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
    .filter(
      (row) =>
        row.groupId === groupId &&
        (status === "total" ? row.item.status !== "Cancelled" : row.item.status === status),
    )
    .map(({ item }) => ({
      id: item.id,
      code: item.code,
      fullName: names.get(item.participantId) ?? "—",
      registeredAt: item.registeredAt,
      status: item.status,
    }))
    .sort((a, b) => a.registeredAt.localeCompare(b.registeredAt) || a.id - b.id);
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

// Columns and XML elements follow report-spec.md mục 4.4; `null` cells stay empty or are omitted.
export function reportExport(filter: ReportFilter, format: string) {
  if (format !== "csv" && format !== "xml")
    throw new ManagementError(400, "Định dạng báo cáo không hợp lệ.");
  const name = `sevent-report-${filter.from}-${filter.to}.${format}`;
  const rows = reportSummary(filter).groups.map((row) => ({
    groupId: row.id,
    groupName: row.label,
    confirmed: row.Confirmed,
    waitlisted: row.Waitlisted,
    cancelled: row.Cancelled,
    attended: row.Attended,
    absent: row.Absent,
    capacity: row.capacity,
    totalRegistrations: row.total,
    attendanceRate: row.attendanceRate,
    cancellationRate: row.cancellationRate,
    fillRate: row.fillRate,
    averageRating: row.averageRating,
    certificatesIssued: row.certificatesIssued,
  }));
  if (format === "csv") {
    const header = [
      "Nhóm",
      "Đã xác nhận",
      "Chờ",
      "Đã hủy",
      "Có mặt",
      "Vắng",
      "Sức chứa",
      "Tổng lượt đăng ký",
      "Tỷ lệ có mặt",
      "Tỷ lệ hủy",
      "Tỷ lệ lấp đầy",
      "Điểm đánh giá TB",
      "Chứng nhận đã cấp",
    ];
    const lines = rows.map(({ groupId: _groupId, ...row }) =>
      Object.values(row).map((value) => (value === null ? "" : value)),
    );
    return {
      name,
      type: "text/csv; charset=utf-8",
      body:
        "\uFEFF" +
        [header, ...lines].map((row) => row.map(csvCell).join(",")).join("\r\n") +
        "\r\n",
    };
  }
  const body = rows.map(
    (row) =>
      "  <row>" +
      Object.entries(row)
        .filter(([, value]) => value !== null)
        .map(([field, value]) => `<${field}>${xmlEscape(value!)}</${field}>`)
        .join("") +
      "</row>",
  );
  return {
    name,
    type: "application/xml; charset=utf-8",
    body: [
      '<?xml version="1.0" encoding="UTF-8"?>',
      `<report from="${filter.from}" to="${filter.to}" groupBy="${filter.groupBy}">`,
      ...body,
      "</report>",
    ].join("\n"),
  };
}
