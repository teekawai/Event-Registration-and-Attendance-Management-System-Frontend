import { beforeEach, describe, expect, it } from "vitest";
import { createMockAccount } from "../auth/mock-auth.server";
import { events, seed, sessions } from "../management/mock.server";
import { createRegistration, registrations } from "../registration/store.server";
import { mockAttendance } from "./mock.server";

const staff = { email: "phase4-staff@example.org", fullName: "Staff thử", role: "Staff" } as const;
const speaker = {
  email: "phase4-speaker@example.org",
  fullName: "Speaker thử",
  role: "Speaker",
} as const;
let staffId: number;
let speakerId: number;

beforeEach(() => {
  seed();
  staffId = (createMockAccount(staff, "mock1234") ?? { id: staffId }).id;
  speakerId = (createMockAccount(speaker, "mock1234") ?? { id: speakerId }).id;
  events[0].staff = [staffId];
  events[0].status = "Published";
  sessions[0].speakerIds = [speakerId];
});

function newRegistration(status: "Confirmed" | "Waitlisted") {
  const item = createRegistration({
    sessionId: sessions[0].id,
    participantId: -2,
    status,
    by: "Thử",
  });
  return item;
}

describe("attendance mock", () => {
  it("enforces the check-in boundary, session scope and idempotency", async () => {
    const item = newRegistration("Confirmed");
    try {
      const session = sessions[0];
      let now = Date.parse(session.startAt) - 31 * 60_000;
      const gateway = mockAttendance(staff, () => now);
      await expect(gateway.checkIn(session.id, item.code)).rejects.toMatchObject({ status: 422 });
      now += 60_000;
      await expect(gateway.checkIn(sessions[1].id, item.code)).rejects.toMatchObject({
        status: 404,
      });
      const first = await gateway.checkIn(session.id, item.code);
      now += 60_000;
      expect(await gateway.checkIn(session.id, item.code)).toMatchObject({
        alreadyAttended: true,
        checkInAt: first.checkInAt,
      });
      expect(item.history.map((change) => change.to)).toEqual(["Attended", "Confirmed"]);
    } finally {
      registrations.splice(registrations.indexOf(item), 1);
    }
  });

  it("finalizes only confirmed registrations and supports audited corrections", async () => {
    const session = sessions[0];
    const records = registrations.filter((item) => item.sessionId === session.id);
    const snapshots = records.map((item) => ({ ...item, history: [...item.history] }));
    const waiting = newRegistration("Waitlisted");
    let now = Date.parse(session.endAt);
    const gateway = mockAttendance(staff, () => now);
    try {
      await expect(gateway.finalize(session.id)).rejects.toMatchObject({ status: 422 });
      now++;
      const pending = records.filter((item) => item.status === "Confirmed");
      expect((await gateway.finalize(session.id)).markedAbsent).toBe(pending.length);
      expect((await gateway.finalize(session.id)).markedAbsent).toBe(0);
      expect(waiting.status).toBe("Waitlisted");
      const [absent] = pending;
      await expect(gateway.checkIn(session.id, absent.code)).rejects.toMatchObject({ status: 400 });
      await gateway.checkIn(session.id, absent.code, "Nhập nhầm");
      expect(absent.history[0]).toMatchObject({
        from: "Absent",
        to: "Attended",
        note: "Nhập nhầm",
      });
      const summary = await mockAttendance(speaker).summary(session.id);
      expect(summary.attendanceRate).toBe(100 / pending.length);
      events[0].status = "Completed";
      await expect(gateway.checkIn(session.id, pending[1].code, "Nhầm")).rejects.toMatchObject({
        status: 422,
      });
    } finally {
      for (const [i, item] of records.entries()) Object.assign(item, snapshots[i]);
      registrations.splice(registrations.indexOf(waiting), 1);
      events[0].status = "Published";
    }
  });

  it("rechecks assignments and keeps Speaker read-only", async () => {
    const session = sessions[0];
    const gateway = mockAttendance(speaker);
    expect((await gateway.list()).sessions.map((item) => item.id)).toEqual([session.id]);
    await expect(gateway.finalize(session.id)).rejects.toMatchObject({ status: 403 });
    await expect(gateway.people(sessions[1].id, new URLSearchParams())).rejects.toMatchObject({
      status: 403,
    });
    session.speakerIds = [];
    expect((await gateway.list()).sessions).toEqual([]);
    await expect(gateway.summary(session.id)).rejects.toMatchObject({ status: 403 });
  });

  it("counts only seats in use in the Speaker session list (FR-SP-01)", async () => {
    const session = sessions[0];
    const summary = await mockAttendance(staff).summary(session.id);
    expect(summary.waitlisted + summary.cancelled).toBeGreaterThan(0);
    const [row] = (await mockAttendance(speaker).list()).sessions;
    expect(row.registrationCount).toBe(summary.attended + summary.confirmed + summary.absent);
    expect(row.summary).toMatchObject({ confirmed: summary.confirmed });
  });

  it("keeps the summary independent of Staff search and status filters", async () => {
    const session = sessions[0];
    const gateway = mockAttendance(staff);
    const before = await gateway.summary(session.id);
    const results = await gateway.people(
      session.id,
      new URLSearchParams({ q: "k7m2", status: "Confirmed" }),
    );
    expect(results.items.map((item) => item.code)).toEqual(["K7M2QX9A"]);
    expect(
      (await gateway.people(session.id, new URLSearchParams())).items.every(
        (item) => item.status !== "Cancelled",
      ),
    ).toBe(true);
    expect(await gateway.summary(session.id)).toEqual(before);
    expect(before.attendanceRate).toBeNull();
  });

  it("reports 92.78 percent after closing seven pending places out of ninety-seven", async () => {
    const session = { ...sessions[0], id: 999999, capacity: 100, speakerIds: [speakerId] };
    sessions.push(session);
    const created = Array.from({ length: 97 }, (_, index) =>
      createRegistration({
        sessionId: session.id,
        participantId: -(index + 1),
        by: "Thử",
        status: index < 90 ? "Attended" : "Confirmed",
      }),
    );
    const staffGateway = mockAttendance(staff, () => Date.parse(session.endAt) + 1);
    const speakerGateway = mockAttendance(speaker);
    try {
      expect(await speakerGateway.summary(session.id)).toMatchObject({
        attended: 90,
        absent: 0,
        confirmed: 7,
        attendanceRate: 100,
      });
      expect(await staffGateway.finalize(session.id)).toEqual({ markedAbsent: 7 });
      const summary = await speakerGateway.summary(session.id);
      expect(summary).toMatchObject({ attended: 90, absent: 7, confirmed: 0 });
      expect(summary.attendanceRate).toBeCloseTo(92.78, 2);
    } finally {
      for (const record of created) registrations.splice(registrations.indexOf(record), 1);
      sessions.splice(sessions.indexOf(session), 1);
    }
  });
});
