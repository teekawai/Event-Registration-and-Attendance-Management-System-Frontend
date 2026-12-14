import { beforeEach, describe, expect, it, vi } from "vitest";

const admin = { role: "Admin", email: "admin@sevent.local", fullName: "Admin" } as const;
const organiser = { role: "Organiser", email: "organiser1@sevent.local", fullName: "Nguyễn Minh An" } as const;

async function setup() {
  vi.resetModules();
  const management = await import("../management/mock.server");
  const { registrations, createRegistration } = await import("../registration/store.server");
  const { mockReporting } = await import("./mock.server");
  const { parseReportFilter, vnDay } = await import("./report.server");
  const { parseRegistrations } = await import("./xml-schema.server");
  management.seed();
  const gateway = mockReporting(admin);
  const owned = management.events[0];
  const event = { ...owned, id: 991, name: "Ngày hội kiểm thử & báo cáo", categoryId: 2 };
  const startAt = "2026-12-01T17:00:00.000Z";
  const session = { ...management.sessions[0], id: 991, eventId: event.id, startAt, endAt: "2026-12-01T18:00:00.000Z", capacity: 200 };
  management.events.push(event);
  management.sessions.push(session);
  const people = management.mockDirectory().filter(user => user.role === "Participant");
  const row = (email: string, name = "Người tham dự") =>
    `<registration><email>${email}</email><fullName>${name}</fullName><categoryName>Ngày hội</categoryName><eventId>${event.id}</eventId><sessionId>${session.id}</sessionId><sessionStartAt>${session.startAt}</sessionStartAt><status>Confirmed</status></registration>`;
  const upload = (rows: string[]) => new File(["<registrations>\n" + rows.join("\n") + "\n</registrations>"], "import.xml");
  return { ...management, gateway, mockReporting, parseReportFilter, parseRegistrations, vnDay,
    event, session, registrations, createRegistration, people, row, upload };
}

let demo: Awaited<ReturnType<typeof setup>>;
beforeEach(async () => { demo = await setup(); });

describe("Phase 6 reporting and XML", () => {
  it("includes the VN date boundary, excludes draft/cancelled, and drills into exactly 70 absences", async () => {
    const { createRegistration, event, gateway, parseReportFilter, session } = demo;
    for (let i = 0; i < 70; i++) createRegistration({ sessionId: session.id, participantId: -400 - i, status: "Absent", by: "Demo" });
    const outside = { ...session, id: 992, startAt: "2026-12-01T16:59:59.999Z" };
    demo.sessions.push(outside);
    createRegistration({ sessionId: outside.id, participantId: -401, status: "Attended", by: "Demo" });
    for (const [index, status] of (["Draft", "Cancelled"] as const).entries()) {
      const id = 993 + index;
      demo.events.push({ ...event, id, status });
      demo.sessions.push({ ...session, id, eventId: id });
      createRegistration({ sessionId: id, participantId: -401, status: "Confirmed", by: "Demo" });
    }
    const filter = parseReportFilter(new URLSearchParams({ from: "2026-12-02", to: "2026-12-02", categoryId: "2" }));
    const report = await gateway.report(filter);
    expect(report.totals).toMatchObject({ total: 70, Absent: 70, Attended: 0 });
    expect(report.kpis).toMatchObject({ totalRegistrations: 70, absent: 70, attendanceRate: 0, fillRate: 0.35, averageRating: null });
    expect(report.groups).toMatchObject([{ id: 2, Absent: 70 }]);
    const detail = await gateway.details(filter, 2, "Absent", new URLSearchParams({ page: "4" }));
    expect(detail.page).toMatchObject({ total: 70, page: 4 });
    expect(detail.page.items).toHaveLength(10);
    const csv = await gateway.exportReport(filter, "csv");
    expect(String(csv.body).charCodeAt(0)).toBe(0xfeff);
    // report-spec.md mục 4.4: counts, capacity, total, three rates, rating and certificates.
    expect(String(csv.body)).toContain('"Ngày hội","0","0","0","0","70","200","70","0","0","0.35","","0"');
    const xml = await gateway.exportReport(filter, "xml");
    expect(String(xml.body)).toContain("<absent>70</absent><capacity>200</capacity>");
    expect(String(xml.body)).not.toContain("<averageRating>");
  });

  it("enforces Organiser scope and returns five waitlisted registrations", async () => {
    const gateway = demo.mockReporting(organiser);
    const query = new URLSearchParams({ from: "2026-12-02", to: "2026-12-02" });
    for (let i = 0; i < 5; i++) demo.createRegistration({ sessionId: demo.session.id, participantId: -400 - i, status: "Waitlisted", by: "Demo" });
    const filter = demo.parseReportFilter(query, demo.event.id);
    expect((await gateway.details(filter, demo.session.id, "Waitlisted", new URLSearchParams())).page.total).toBe(5);
    const other = demo.events.find(event => event.organiserId !== demo.event.organiserId)!;
    await expect(gateway.exportReport(demo.parseReportFilter(query, other.id), "csv")).rejects.toMatchObject({ status: 403 });
    await expect(gateway.report(demo.parseReportFilter(query))).rejects.toMatchObject({ status: 403 });
    expect(() => demo.parseReportFilter(new URLSearchParams({ from: "2026-02-30", to: "2026-03-10" }))).toThrow();
  });

  it("exports empty and five-status XML in session/registration order", async () => {
    const { gateway, event, session, people, parseRegistrations } = demo;
    expect(parseRegistrations(String((await gateway.exportRegistrations(event.id)).body))).toEqual({ rows: [], errors: [] });
    for (const [index, status] of (["Confirmed", "Waitlisted", "Attended", "Absent", "Cancelled"] as const).entries()) {
      demo.createRegistration({ sessionId: session.id, participantId: people[index].id, status, by: "Demo",
        registeredAt: `2026-11-${10 + index}T00:00:00.000Z` });
    }
    const { rows, errors } = parseRegistrations(String((await gateway.exportRegistrations(event.id)).body));
    expect(errors).toEqual([]);
    expect(rows.map(row => row.values.status)).toEqual(["Confirmed", "Waitlisted", "Attended", "Absent", "Cancelled"]);
  });

  it("returns schema errors before business errors and rejects DTD or oversized uploads", async () => {
    const { gateway, event, upload, row } = demo;
    const bad = row("bad-email").replace("<eventId>991</eventId>", "<eventId>abc</eventId>").replace("<status>Confirmed</status>", "");
    const result = await gateway.importRegistrations(event.id, upload([bad]));
    expect(result).toMatchObject({ stage: "Schema", errors: [{ field: "eventId" }, { field: "status" }] });
    const dtd = new File(["<!DOCTYPE registrations [<!ENTITY ref SYSTEM 'file:///forbidden'>]><registrations/>"], "test.xml");
    expect(await gateway.importRegistrations(event.id, dtd)).toMatchObject({ stage: "Schema", errors: [{ line: 0, message: expect.stringContaining("DTD") }] });
    const large = new File([" ".repeat(2 * 1024 * 1024 + 1)], "test.xml");
    expect(await gateway.importRegistrations(event.id, large)).toMatchObject({ stage: "Schema" });
    const tooMany = upload(Array.from({ length: 2001 }, (_, index) => row(`row${index}@example.org`)));
    expect(await gateway.importRegistrations(event.id, tooMany)).toMatchObject({ stage: "Schema", errors: [{ line: 0 }] });
  });

  it("imports 25 rows and three new accounts atomically after rejecting a duplicate on the last row", async () => {
    const { gateway, event, session, people, upload, row, registrations, parseReportFilter, vnDay } = demo;
    const oldCount = registrations.length;
    const accounts = demo.mockDirectory().length;
    const rows = people.slice(0, 22).map(user => row(user.email));
    for (let i = 0; i < 3; i++) rows.push(row(`new-import-${i}@example.org`));
    const day = vnDay(Date.parse(session.startAt));
    const filter = parseReportFilter(new URLSearchParams({ from: day, to: day }), event.id);
    expect(await gateway.importRegistrations(event.id, upload([...rows, rows[0]]))).toMatchObject({ stage: "Business", errors: [{ field: "email" }] });
    expect(registrations).toHaveLength(oldCount);
    expect(demo.mockDirectory()).toHaveLength(accounts);
    expect((await gateway.report(filter)).totals.total).toBe(0);
    expect(await gateway.importRegistrations(event.id, upload(rows))).toEqual({ imported: 25, createdAccounts: 3 });
    expect((await gateway.report(filter)).totals.total).toBe(25);
    expect(registrations.filter(item => item.sessionId === session.id).every(item => item.source === "XmlImport")).toBe(true);
  });

  it("drops Cancelled from the total cell and lists the drill-down by registeredAt ascending", async () => {
    const { createRegistration, event, gateway, parseReportFilter, people, session } = demo;
    const entries = [
      ["Confirmed", "2026-11-12T00:00:00.000Z"],
      ["Cancelled", "2026-11-09T00:00:00.000Z"],
      ["Waitlisted", "2026-11-10T00:00:00.000Z"],
      ["Absent", "2026-11-11T00:00:00.000Z"],
    ] as const;
    for (const [index, [status, registeredAt]] of entries.entries())
      createRegistration({ sessionId: session.id, participantId: people[index].id, status, by: "Demo", registeredAt });
    const filter = parseReportFilter(new URLSearchParams({ from: "2026-12-02", to: "2026-12-02", categoryId: String(event.categoryId) }));
    const detail = await gateway.details(filter, event.categoryId, "total", new URLSearchParams());
    expect(detail.page.items.map(item => item.status)).toEqual(["Waitlisted", "Absent", "Confirmed"]);
    expect(detail.page.items.map(item => item.registeredAt)).toEqual(
      [...detail.page.items.map(item => item.registeredAt)].sort(),
    );
    const cancelled = await gateway.details(filter, event.categoryId, "Cancelled", new URLSearchParams());
    expect(cancelled.page.items.map(item => item.status)).toEqual(["Cancelled"]);
    const { report } = { report: await gateway.report(filter) };
    expect(report.totals).toMatchObject({ total: 3, Cancelled: 1 });
  });

  it("orders session rows by startAt ascending, not by title", async () => {
    const { event, gateway, parseReportFilter, session } = demo;
    // Both sessions fall on the same VN day; the earlier one has the later title alphabetically.
    demo.sessions.push(
      { ...session, id: 995, title: "Z phiên sớm", startAt: "2026-12-01T17:00:00.000Z", endAt: "2026-12-01T18:00:00.000Z" },
      { ...session, id: 996, title: "A phiên muộn", startAt: "2026-12-02T10:00:00.000Z", endAt: "2026-12-02T11:00:00.000Z" },
    );
    demo.sessions.splice(demo.sessions.indexOf(session), 1);
    const filter = parseReportFilter(new URLSearchParams({ from: "2026-12-02", to: "2026-12-02" }), event.id);
    const report = await gateway.report(filter);
    expect(report.groups.map(group => [group.id, group.label])).toEqual([
      [995, "Z phiên sớm"],
      [996, "A phiên muộn"],
    ]);
    expect(report.groups.every(group => group.certificatesIssued === null)).toBe(true);
    expect(report.groups[0]).not.toHaveProperty("startAt");
  });
});
