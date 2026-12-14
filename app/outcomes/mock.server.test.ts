import { beforeEach, describe, expect, it, vi } from "vitest";

const admin = { role: "Admin", email: "admin@sevent.local", fullName: "Admin" } as const;
const mai = {
  role: "Participant",
  email: "participant1@sevent.local",
  fullName: "Trần Mai",
} as const;
const an = { role: "Participant", email: "participant2@sevent.local", fullName: "Đỗ An" } as const;
const speaker = {
  role: "Speaker",
  email: "phase5-speaker@example.org",
  fullName: "Speaker thử",
} as const;

async function load() {
  vi.resetModules();
  const auth = await import("../auth/mock-auth.server");
  const management = await import("../management/mock.server");
  const { registrations, createRegistration } = await import("../registration/store.server");
  const { mockOutcomes, certificateNumber } = await import("./mock.server");
  const { mockRegistration } = await import("../registration/mock.server");
  management.seed();
  const event = management.events.find((event) => event.status === "Completed")!;
  const session = management.sessions.find((session) => session.eventId === event.id)!;
  const maiId = management.mockDirectory().find((user) => user.email === mai.email)!.id;
  const anId = management.mockDirectory().find((user) => user.email === an.email)!.id;
  const assigned = auth.createMockAccount(speaker, "mock1234")!;
  session.speakerIds.push(assigned.id);
  return {
    ...management,
    registrations,
    createRegistration,
    mockOutcomes,
    certificateNumber,
    mockRegistration,
    event,
    session,
    maiId,
    anId,
  };
}

let env: Awaited<ReturnType<typeof load>>;
const emptyQuery = () => new URLSearchParams();
beforeEach(async () => {
  env = await load();
});

describe("Phase 5 outcomes", () => {
  it("validates rating and length, prevents duplicate feedback and updates canFeedback", async () => {
    const item = env.registrations.find(
      (item) => item.sessionId === env.session.id && item.participantId === env.maiId,
    )!;
    const gateway = env.mockOutcomes(mai);
    await expect(gateway.sendFeedback(item.id, 0, "")).rejects.toMatchObject({
      status: 400,
      fields: { rating: expect.any(String) },
    });
    await expect(gateway.sendFeedback(item.id, 5, "a".repeat(1001))).rejects.toMatchObject({
      status: 400,
    });
    await expect(env.mockOutcomes(an).sendFeedback(item.id, 5, "")).rejects.toMatchObject({
      status: 403,
    });
    expect(
      (await env.mockRegistration(mai).myRegistrations(emptyQuery())).find(
        (row) => row.id === item.id,
      )?.canFeedback,
    ).toBe(true);
    await gateway.sendFeedback(item.id, 5, "a".repeat(1000));
    await expect(gateway.sendFeedback(item.id, 1, "")).rejects.toMatchObject({ status: 409 });
    expect(
      (await env.mockRegistration(mai).myRegistrations(emptyQuery())).find(
        (row) => row.id === item.id,
      )?.canFeedback,
    ).toBe(false);
    const absent = env.createRegistration({
      sessionId: env.session.id,
      participantId: env.anId,
      status: "Absent",
      by: "Test",
    });
    await expect(env.mockOutcomes(an).sendFeedback(absent.id, 1, "")).rejects.toMatchObject({
      status: 422,
    });
  });

  it("aggregates the whole session and strips identity for Speaker", async () => {
    const adminGateway = env.mockOutcomes(admin);
    const speakerGateway = env.mockOutcomes(speaker);
    expect((await adminGateway.feedback(env.session.id, emptyQuery())).averageRating).toBeNull();
    for (const [index, record] of env.registrations
      .filter((item) => item.sessionId === env.session.id && item.status === "Attended")
      .slice(0, 3)
      .entries()) {
      const user = env.mockDirectory().find((user) => user.id === record.participantId)!;
      await env.mockOutcomes(user).sendFeedback(record.id, index === 0 ? 5 : 4, "");
    }
    const named = await adminGateway.feedback(env.session.id, emptyQuery());
    expect(named.page.items.every((row) => row.participantName)).toBe(true);
    const anonymous = await speakerGateway.feedback(
      env.session.id,
      new URLSearchParams({ rating: "4", pageSize: "1", page: "2" }),
    );
    expect(anonymous.averageRating).toBeCloseTo(4.33, 2);
    expect(anonymous.totalFeedback).toBe(3);
    expect(anonymous.page).toMatchObject({ total: 2, page: 2, items: [{ participantName: null }] });
    expect(anonymous.page.items[0]).not.toHaveProperty("email");
    await expect(speakerGateway.feedback(env.sessions[0].id, emptyQuery())).rejects.toMatchObject({
      status: 403,
    });
  });

  it("excludes waitlisted places, counts pending places, and enforces certificate ownership", async () => {
    const gateway = env.mockOutcomes(admin);
    env.createRegistration({
      sessionId: env.session.id,
      participantId: env.maiId,
      status: "Waitlisted",
      by: "Test",
    });
    env.createRegistration({
      sessionId: env.session.id,
      participantId: env.anId,
      status: "Confirmed",
      by: "Test",
    });
    const before = await gateway.eligibility(
      env.event.id,
      new URLSearchParams({ pageSize: "100" }),
    );
    expect(before.rows.items.find((row) => row.participantId === env.anId)).toMatchObject({
      eligible: false,
      totalSessions: 1,
    });
    expect(before.rows.items.find((row) => row.participantId === env.maiId)).toMatchObject({
      eligible: true,
      totalSessions: 1,
    });
    await expect(gateway.issue(env.events[0].id)).rejects.toMatchObject({ status: 422 });
    expect((await gateway.issue(env.event.id)).issued).toBe(before.eligibleCount);
    const [cert] = await env.mockOutcomes(mai).myCertificates();
    expect((await gateway.certificate(cert.id)).fullName).toBe(mai.fullName);
    await expect(env.mockOutcomes(an).certificate(cert.id)).rejects.toMatchObject({ status: 403 });
    expect(env.certificateNumber(123, "2026-12-20T00:00:00Z")).toBe("SEV-2026-000123");
  });

  it("is eligible with one Attended registration whatever the other sessions are (BR-34)", async () => {
    const gateway = env.mockOutcomes(admin);
    const participantId = 9100;
    const status = ["Attended", "Absent", "Absent", "Confirmed", "Waitlisted"] as const;
    for (const [index, value] of status.entries()) {
      const session =
        index === 0 ? env.session : { ...env.session, id: 9200 + index, eventId: env.event.id };
      if (index) env.sessions.push(session);
      env.createRegistration({ sessionId: session.id, participantId, status: value, by: "Test" });
    }
    const rows = await gateway.eligibility(env.event.id, new URLSearchParams({ pageSize: "100" }));
    // 1 of 4 counted sessions: below the old 80% threshold, still eligible.
    expect(rows.rows.items.find((row) => row.participantId === participantId)).toMatchObject({
      attended: 1,
      totalSessions: 4,
      eligible: true,
    });
  });

  it("issues for all 120 eligible participants exactly once despite a display filter and concurrent calls", async () => {
    const gateway = env.mockOutcomes(admin);
    const event = env.events[2];
    event.status = "Completed";
    const session = { ...env.session, id: 6789, eventId: event.id };
    env.sessions.push(session);
    for (let i = 0; i < 120; i++) {
      env.createRegistration({
        sessionId: session.id,
        participantId: 8000 + i,
        status: "Attended",
        by: "Test",
      });
    }
    const filtered = await gateway.eligibility(
      event.id,
      new URLSearchParams({ q: "không tồn tại" }),
    );
    expect(filtered).toMatchObject({ eligibleCount: 120, issuedCount: 0, rows: { total: 0 } });
    const results = await Promise.all([gateway.issue(event.id), gateway.issue(event.id)]);
    expect(results.map((result) => result.issued).sort((a, b) => a - b)).toEqual([0, 120]);
    expect((await gateway.eligibility(event.id, emptyQuery())).issuedCount).toBe(120);
  });
});
