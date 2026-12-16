import { emailPattern } from "../auth/auth";
import { createImportedParticipants } from "../auth/mock-auth.server";
import { defaultLang, type Lang } from "../i18n/lang";
import xml from "../i18n/messages/xml";
import { ManagementError, type Actor } from "../management/contracts";
import {
  categories,
  events,
  mockDirectory,
  normalize,
  seed,
  sessions,
  type StoredSession,
} from "../management/mock.server";
import { createRegistration, registrations } from "../registration/store.server";
import {
  canImportXml,
  maxXmlBytes,
  type MockReport,
  type ReportingGateway,
  type ReportFilter,
  type XmlIssue,
} from "./contracts";
import { reportDetail, reportExport, reportSummary, xmlEscape } from "./report.server";
import { parseRegistrations, schemaError, xmlIssue, xmlSchema } from "./xml-schema.server";

const xmlType = "application/xml; charset=utf-8";
const activeForConflict = new Set(["Confirmed", "Waitlisted", "Attended"]);

// Only the Schema-stage upload checks follow `lang`; the other messages imitate the Backend and stay Vietnamese.
export function mockReporting(
  actor: Actor,
  lang: Lang = defaultLang,
): Omit<ReportingGateway, "report"> & { report(filter: ReportFilter): Promise<MockReport> } {
  seed();
  const actorId = mockDirectory().find((user) => user.email === actor.email)?.id;
  function requireManager() {
    if (actor.role !== "Admin" && actor.role !== "Organiser")
      throw new ManagementError(403, "Bạn không có quyền truy cập báo cáo.");
  }
  function eventAccess(eventId: number) {
    requireManager();
    const event = events.find((item) => item.id === eventId);
    if (!event) throw new ManagementError(404, "Không tìm thấy sự kiện.");
    if (actor.role !== "Admin" && event.organiserId !== actorId)
      throw new ManagementError(403, "Bạn không có quyền truy cập sự kiện này.");
    return event;
  }
  function reportAccess(filter: ReportFilter) {
    requireManager();
    if (filter.eventId !== undefined) eventAccess(filter.eventId);
    else if (actor.role !== "Admin") throw new ManagementError(403, "Chọn sự kiện được phân công.");
    if (
      filter.sessionId !== undefined &&
      !sessions.some((item) => item.id === filter.sessionId && item.eventId === filter.eventId)
    ) {
      throw new ManagementError(400, "Phiên không thuộc sự kiện đang xem.");
    }
  }

  return {
    async report(filter) {
      reportAccess(filter);
      return reportSummary(filter);
    },
    async details(filter, groupId, status, query) {
      reportAccess(filter);
      return reportDetail(filter, groupId, status, query);
    },
    async exportReport(filter, format) {
      reportAccess(filter);
      return reportExport(filter, format);
    },
    async schema() {
      requireManager();
      return { name: "registrations.xsd", type: xmlType, body: xmlSchema };
    },
    async exportRegistrations(eventId) {
      const event = eventAccess(eventId);
      const categoryName = categories.find((item) => item.id === event.categoryId)?.name ?? "";
      const scoped = new Map(
        sessions.filter((item) => item.eventId === eventId).map((item) => [item.id, item]),
      );
      const people = new Map(mockDirectory().map((user) => [user.id, user]));
      const rows = registrations
        .filter((item) => scoped.has(item.sessionId))
        .sort(
          (a, b) =>
            a.sessionId - b.sessionId ||
            a.registeredAt.localeCompare(b.registeredAt) ||
            a.id - b.id,
        )
        .map((item) => {
          const user = people.get(item.participantId);
          const data = {
            email: user?.email ?? "",
            fullName: user?.fullName ?? "",
            phone: user?.phone,
            categoryName,
            eventId,
            sessionId: item.sessionId,
            sessionStartAt: scoped.get(item.sessionId)!.startAt,
            status: item.status,
            code: item.code,
            registeredAt: item.registeredAt,
            checkInAt: item.checkInAt,
            source: item.source,
          };
          return (
            "  <registration>" +
            Object.entries(data)
              .filter(([, value]) => value !== undefined)
              .map(([field, value]) => `<${field}>${xmlEscape(value!)}</${field}>`)
              .join("") +
            "</registration>"
          );
        });
      return {
        name: `registrations-event-${eventId}.xml`,
        type: xmlType,
        body: [
          '<?xml version="1.0" encoding="UTF-8"?>',
          "<registrations>",
          ...rows,
          "</registrations>",
        ].join("\n"),
      };
    },
    async importRegistrations(eventId, file) {
      const event = eventAccess(eventId);
      if (!canImportXml(event.status))
        throw new ManagementError(
          422,
          "Chỉ nhập khi sự kiện đã công bố hoặc đã đóng đăng ký.",
          {},
          "INVALID_STATE",
        );
      if (!file || !/\.xml$/i.test(file.name) || file.size > maxXmlBytes || file.size === 0)
        return schemaError(xml[lang].chooseUtf8Xml);
      let text: string;
      try {
        text = new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer());
      } catch {
        return schemaError(xml[lang].needUtf8);
      }
      // Recheck state and ownership after reading the upload, then validate and commit synchronously.
      if (!canImportXml(eventAccess(eventId).status))
        throw new ManagementError(422, "Trạng thái sự kiện đã thay đổi.", {}, "INVALID_STATE");
      const { rows, errors: structure } = parseRegistrations(text, lang);
      if (structure.length) return { stage: "Schema", errors: structure };

      const errors: XmlIssue[] = [];
      const users = new Map(mockDirectory().map((user) => [normalize(user.email), user]));
      const reservedAdmin = "admin@sevent.local";
      const categoriesById = new Map(categories.map((category) => [category.id, category.name]));
      const sessionsById = new Map(sessions.map((session) => [session.id, session]));
      const occupied = new Map<number, number>();
      const existing = new Map<number, typeof registrations>();
      for (const item of registrations) {
        if (item.status === "Confirmed" || item.status === "Attended")
          occupied.set(item.sessionId, (occupied.get(item.sessionId) ?? 0) + 1);
        const items = existing.get(item.participantId);
        if (items) items.push(item);
        else existing.set(item.participantId, [item]);
      }
      const staged: {
        email: string;
        session: StoredSession;
        status: "Confirmed" | "Waitlisted";
      }[] = [];
      const profiles = new Map<string, { email: string; fullName: string; phone?: string }>();
      const selected = new Map<string, StoredSession[]>();
      for (const row of rows) {
        const v = row.values;
        const email = normalize(v.email ?? "");
        const fullName = v.fullName ?? "";
        const user = users.get(email);
        const session = sessionsById.get(Number(v.sessionId));
        const prior = selected.get(email) ?? [];
        const before = errors.length;
        const add = (field: string, message: string) =>
          errors.push(xmlIssue(field, message, row.line, row.column));
        if (!emailPattern.test(email) || email.length > 255) add("email", "Nhập email hợp lệ.");
        if (email === reservedAdmin || (user && user.role !== "Participant"))
          add("email", "Email đã thuộc tài khoản không phải Participant.");
        if (fullName.length < 2 || fullName.length > 100)
          add("fullName", "Họ tên phải có từ 2 đến 100 ký tự.");
        if (v.phone && !/^\+?\d{9,15}$/.test(v.phone)) add("phone", "Số điện thoại không hợp lệ.");
        if (v.categoryName !== categoriesById.get(event.categoryId))
          add("categoryName", "Loại sự kiện không khớp.");
        if (Number(v.eventId) !== eventId) add("eventId", "Mã sự kiện không khớp.");
        if (!session || session.eventId !== eventId) add("sessionId", "Phiên không thuộc sự kiện.");
        if (
          session &&
          (!/(Z|[+-]\d\d:\d\d)$/.test(v.sessionStartAt ?? "") ||
            Date.parse(v.sessionStartAt ?? "") !== Date.parse(session.startAt))
        )
          add("sessionStartAt", "Thời điểm bắt đầu phiên không khớp hoặc thiếu múi giờ.");
        if (v.status !== "Confirmed" && v.status !== "Waitlisted")
          add("status", "Chỉ nhập Confirmed hoặc Waitlisted.");
        if (session) {
          const mine = user ? (existing.get(user.id) ?? []) : [];
          if (
            prior.some((other) => other.id === session.id) ||
            mine.some((item) => item.sessionId === session.id && item.status !== "Cancelled")
          )
            add("email", "Email đã đăng ký phiên này hoặc bị lặp trong tệp.");
          const overlaps = (other?: StoredSession) =>
            !!other &&
            other.id !== session.id &&
            other.startAt < session.endAt &&
            session.startAt < other.endAt;
          if (
            prior.some(overlaps) ||
            mine.some(
              (item) =>
                activeForConflict.has(item.status) && overlaps(sessionsById.get(item.sessionId)),
            )
          )
            add("sessionId", "Phiên trùng giờ với lượt đăng ký khác.");
          if (v.status === "Confirmed" && (occupied.get(session.id) ?? 0) >= session.capacity)
            add("status", "Phiên đã hết chỗ xác nhận.");
        }
        if (
          session &&
          errors.length === before &&
          (v.status === "Confirmed" || v.status === "Waitlisted")
        ) {
          prior.push(session);
          selected.set(email, prior);
          if (!user && !profiles.has(email))
            profiles.set(email, { email, fullName, phone: v.phone || undefined });
          if (v.status === "Confirmed")
            occupied.set(session.id, (occupied.get(session.id) ?? 0) + 1);
          staged.push({ email, session, status: v.status });
        }
      }
      if (errors.length) return { stage: "Business", errors };

      const importedAccounts = createImportedParticipants([...profiles.values()]);
      for (const user of importedAccounts) users.set(user.email, user);
      for (const item of staged)
        createRegistration({
          sessionId: item.session.id,
          participantId: users.get(item.email)!.id,
          status: item.status,
          by: actor.fullName,
          source: "XmlImport",
        });
      return { imported: staged.length, createdAccounts: importedAccounts.length };
    },
  };
}
