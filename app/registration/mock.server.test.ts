import type * as Crypto from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Actor } from "../management/contracts";
import type { StoredRegistration } from "./store.server";

// Password hashing cost is irrelevant to these rules and would dominate every fresh seed.
vi.mock("node:crypto", async (importOriginal) => {
  const crypto = await importOriginal<typeof Crypto>();
  const scryptSync = (password: string, salt: string) =>
    crypto
      .createHash("sha512")
      .update(salt + password)
      .digest();
  return { ...crypto, scryptSync };
});
// Sessions and redirects are not exercised here; stubbing react-router keeps each module reload cheap.
vi.mock("react-router", () => ({
  createCookie: () => ({ parse: async () => null, serialize: async () => "" }),
  redirect: (url: string) => new Response(null, { status: 302, headers: { Location: url } }),
}));

// The mocks keep module-level state; every test loads fresh copies of the modules.
async function load() {
  vi.resetModules();
  const auth = await import("../auth/mock-auth.server");
  const management = await import("../management/mock.server");
  const registration = await import("./mock.server");
  const store = await import("./store.server");
  auth.authenticate("admin@sevent.local", "admin");
  return { auth, management, registration, store };
}

type Modules = Awaited<ReturnType<typeof load>>;
type Plan = [title: string, venueId: number, startHour: number, endHour: number, capacity: number];

const admin: Actor = { email: "admin@sevent.local", fullName: "Admin", role: "Admin" };
const mai: Actor = {
  email: "participant1@sevent.local",
  fullName: "Trần Mai",
  role: "Participant",
};
const an: Actor = { email: "participant2@sevent.local", fullName: "Đỗ An", role: "Participant" };

let m: Modules;
beforeEach(async () => {
  m = await load();
});

function participant(name: string): Actor {
  const user = m.auth.registerParticipant(`${name}@example.org`, "matkhau123", name, "");
  if (!user) throw new Error("Participant already exists");
  return user;
}

// Creates an event 30 days ahead, away from the seeded venue bookings.
async function event(plan: Plan[], publish = true) {
  const manage = m.management.mockManagement(admin);
  const [owner] = await manage.organiserOptions();
  const base = Math.floor(Date.now() / 3_600_000) * 3_600_000 + 30 * 86_400_000;
  const at = (hours: number) => new Date(base + hours * 3_600_000).toISOString();
  const { id } = await manage.execute({
    kind: "saveEvent",
    input: {
      name: "Sự kiện thử",
      description: "",
      categoryId: 1,
      organiserId: owner.id,
      startAt: at(0),
      endAt: at(12),
      registrationDeadline: at(-1),
    },
  });
  const sessionIds: number[] = [];
  for (const [title, venueId, start, end, capacity] of plan) {
    const input = { title, venueId, startAt: at(start), endAt: at(end), capacity };
    sessionIds.push((await manage.execute({ kind: "saveSession", eventId: id!, input })).id!);
  }
  if (publish) await manage.execute({ kind: "transition", id: id!, status: "Published", note: "" });
  return { eventId: id!, sessionIds, manage };
}

const gateway = (actor: Actor | null) => m.registration.mockRegistration(actor);

async function seededSessions() {
  const [design, research] = (await gateway(null).publicEvent(1)).sessions;
  return { design, research };
}

describe("register", () => {
  it("confirms up to capacity, then waitlists (boundary rule)", async () => {
    const {
      sessionIds: [id],
    } = await event([["Phiên", 1, 1, 2, 2]]);
    await gateway(participant("a")).register(id);
    expect(await gateway(participant("b")).register(id)).toMatchObject({ status: "Confirmed" });
    expect(await gateway(participant("c")).register(id)).toMatchObject({
      status: "Waitlisted",
      waitlistPosition: 1,
    });
  });

  it("rejects a second active registration on the same session", async () => {
    const {
      sessionIds: [id],
    } = await event([["Phiên", 1, 1, 2, 5]]);
    const user = participant("a");
    const created = await gateway(user).register(id);
    expect(created.code).toMatch(/^[A-HJ-NP-Z2-9]{8}$/);
    await expect(gateway(user).register(id)).rejects.toMatchObject({
      status: 409,
      code: "ALREADY_REGISTERED",
    });
  });

  it("rejects overlapping sessions but accepts back-to-back ones (half-open)", async () => {
    const {
      sessionIds: [first, overlapping, next],
    } = await event([
      ["Phiên 08–10", 1, 8, 10, 5],
      ["Phiên 09–11", 2, 9, 11, 5],
      ["Phiên 10–12", 3, 10, 12, 5],
    ]);
    const user = participant("a");
    await gateway(user).register(first);
    await expect(gateway(user).register(overlapping)).rejects.toMatchObject({
      status: 409,
      code: "SCHEDULE_CONFLICT",
      message: expect.stringContaining("Phiên 08–10"),
    });
    await expect(gateway(user).register(next)).resolves.toMatchObject({ status: "Confirmed" });
  });

  it("rejects a Published event past its registration deadline", async () => {
    const {
      eventId,
      sessionIds: [id],
    } = await event([["Phiên", 1, 1, 2, 5]]);
    m.management.events.find((item) => item.id === eventId)!.registrationDeadline = new Date(
      Date.now() - 60_000,
    ).toISOString();
    await expect(gateway(participant("a")).register(id)).rejects.toMatchObject({
      status: 422,
      code: "REGISTRATION_CLOSED",
    });
  });

  it("rejects a session that has already started while the event is still open", async () => {
    const {
      sessionIds: [id],
    } = await event([["Phiên", 1, 1, 2, 5]]);
    m.management.sessions.find((session) => session.id === id)!.startAt = new Date(
      Date.now() - 60_000,
    ).toISOString();
    await expect(gateway(participant("a")).register(id)).rejects.toMatchObject({
      status: 422,
      code: "REGISTRATION_CLOSED",
    });
  });

  it("rejects closed events", async () => {
    const {
      sessionIds: [draft],
    } = await event([["Phiên", 1, 1, 2, 5]], false);
    const user = participant("a");
    await expect(gateway(user).register(draft)).rejects.toMatchObject({
      status: 422,
      code: "REGISTRATION_CLOSED",
    });
    const [closed] = (await gateway(null).publicEvent(6)).sessions;
    expect(closed.registrationOpen).toBe(false);
    await expect(gateway(user).register(closed.id)).rejects.toMatchObject({
      status: 422,
      code: "REGISTRATION_CLOSED",
    });
  });

  it("only lets Participants register", async () => {
    const { design } = await seededSessions();
    await expect(gateway(null).register(design.id)).rejects.toMatchObject({ status: 403 });
    await expect(gateway(admin).register(design.id)).rejects.toMatchObject({ status: 403 });
  });
});

describe("cancel and waitlist", () => {
  async function fullSession() {
    const {
      sessionIds: [id],
    } = await event([["Phiên", 1, 1, 2, 1]]);
    const users = [participant("a"), participant("b"), participant("c")];
    const places = [];
    for (const user of users) places.push(await gateway(user).register(id));
    return { id, users, places };
  }

  it("promotes the first waitlisted place when a confirmed place is cancelled", async () => {
    const { id, users, places } = await fullSession();
    await gateway(users[0]).cancel(places[0].id);
    const promoted = await gateway(admin).registration(places[1].id);
    expect(promoted.status).toBe("Confirmed");
    expect(promoted.history[0]).toMatchObject({
      from: "Waitlisted",
      to: "Confirmed",
      by: "Hệ thống",
      note: "Tự động xác nhận từ danh sách chờ",
    });
    expect(await gateway(admin).waitlist(id)).toMatchObject([
      { id: places[2].id, waitlistPosition: 1 },
    ]);
    expect((await gateway(users[0]).myRegistrations(new URLSearchParams()))[0]).toMatchObject({
      status: "Cancelled",
      canCancel: false,
    });
  });

  it("only moves the queue when a waitlisted place is cancelled", async () => {
    const { id, users, places } = await fullSession();
    await gateway(users[1]).cancel(places[1].id);
    expect(m.store.sessionCounts(id)).toMatchObject({ confirmed: 1, waitlisted: 1 });
    expect((await gateway(admin).waitlist(id))[0]).toMatchObject({
      id: places[2].id,
      waitlistPosition: 1,
    });
  });

  it("refuses to cancel someone else's place or a started session", async () => {
    const { id, users, places } = await fullSession();
    await expect(gateway(users[1]).cancel(places[0].id)).rejects.toMatchObject({ status: 403 });
    m.management.sessions.find((session) => session.id === id)!.startAt = new Date(
      Date.now() - 60_000,
    ).toISOString();
    await expect(gateway(users[0]).cancel(places[0].id)).rejects.toMatchObject({
      status: 422,
      code: "INVALID_STATE",
    });
  });

  it("promotes waitlisted places in order when capacity grows", async () => {
    const manage = m.management.mockManagement(admin);
    const [session] = (await manage.eventDetail(4)).sessions;
    expect(session).toMatchObject({ capacity: 2, confirmed: 2, waitlisted: 3 });
    const before = await gateway(admin).waitlist(session.id);
    const { title, venueId, startAt, endAt } = session;
    await manage.execute({
      kind: "saveSession",
      eventId: 4,
      id: session.id,
      input: { title, venueId, startAt, endAt, capacity: 4 },
    });
    const after = await gateway(admin).waitlist(session.id);
    expect(after).toMatchObject([{ id: before[2].id, waitlistPosition: 1 }]);
    expect((await manage.eventDetail(4)).sessions[0]).toMatchObject({
      confirmed: 4,
      waitlisted: 1,
    });
  });

  it("cancels every active place when the event is cancelled", async () => {
    const manage = m.management.mockManagement(admin);
    await manage.execute({ kind: "transition", id: 1, status: "Cancelled", note: "Đổi lịch" });
    const mine = await gateway(mai).myRegistrations(new URLSearchParams({ eventId: "1" }));
    expect(mine.length).toBe(2);
    expect(mine.every((item) => item.status === "Cancelled" && !item.canCancel)).toBe(true);
    for (const item of mine) {
      expect((await gateway(admin).registration(item.id)).history[0]).toMatchObject({
        to: "Cancelled",
        by: admin.fullName,
        note: "Sự kiện bị hủy",
      });
    }
    expect((await manage.eventDetail(1)).sessions).toMatchObject([
      { confirmed: 0, waitlisted: 0 },
      { confirmed: 0, waitlisted: 0 },
    ]);
  });

  it("keeps sessions with any registration, even cancelled, from being deleted", async () => {
    const {
      eventId,
      manage,
      sessionIds: [id],
    } = await event([["Phiên", 1, 1, 2, 5]]);
    const user = participant("a");
    await gateway(user).cancel((await gateway(user).register(id)).id);
    await expect(manage.execute({ kind: "deleteSession", eventId, id })).rejects.toMatchObject({
      status: 409,
    });
  });
});

describe("visibility and permissions", () => {
  it("never exposes Draft or Cancelled events publicly", async () => {
    const list = await gateway(null).listPublicEvents(
      new URLSearchParams({ status: "Draft", pageSize: "100" }),
    );
    expect(list.items.map((item) => item.id).sort()).toEqual([1, 4, 6, 7]);
    await expect(gateway(null).publicEvent(2)).rejects.toMatchObject({ status: 404 });
    await expect(gateway(null).publicEvent(5)).rejects.toMatchObject({ status: 404 });
  });

  it("matches the design mockups for the seeded forum", async () => {
    const { design, research } = await seededSessions();
    expect(design).toMatchObject({ seatsLeft: 2, registrationOpen: true });
    expect(research).toMatchObject({ seatsLeft: 0, waitlistCount: 2 });
    const [mine] = (await gateway(mai).publicEvent(1)).sessions.slice(1);
    expect(mine.myRegistration).toMatchObject({ code: "P8N4RT6B", waitlistPosition: 2 });
  });

  it("finds a registration by part of its code", async () => {
    const { design } = await seededSessions();
    const result = await gateway(admin).sessionRegistrations(
      design.id,
      new URLSearchParams({ q: "k7m2" }),
    );
    expect(result.total).toBe(1);
    expect(result.items[0]).toMatchObject({ code: "K7M2QX9A", fullName: "Trần Mai" });
  });

  it("limits registration lists to the owning Organiser or Admin", async () => {
    const { design } = await seededSessions();
    const owner: Actor = {
      email: "organiser1@sevent.local",
      fullName: "Nguyễn Minh An",
      role: "Organiser",
    };
    const other: Actor = {
      email: "organiser2@sevent.local",
      fullName: "Trần Hải Yến",
      role: "Organiser",
    };
    await expect(gateway(owner).waitlist(design.id)).resolves.toEqual([]);
    await expect(
      gateway(other).sessionRegistrations(design.id, new URLSearchParams()),
    ).rejects.toMatchObject({ status: 403 });
    await expect(gateway(mai).waitlist(design.id)).rejects.toMatchObject({ status: 403 });
  });

  it("lets a Participant read only their own registration", async () => {
    const [own] = await gateway(mai).myRegistrations(new URLSearchParams({ status: "Confirmed" }));
    expect(own.code).toBe("K7M2QX9A");
    await expect(gateway(mai).registration(own.id)).resolves.toMatchObject({ source: "Web" });
    await expect(gateway(an).registration(own.id)).rejects.toMatchObject({ status: 403 });
  });
});

describe("sorting", () => {
  it("falls back to the default order for an unknown sort", async () => {
    const valid = await gateway(null).listPublicEvents(new URLSearchParams());
    const unknown = await gateway(null).listPublicEvents(new URLSearchParams({ sort: "x" }));
    expect(unknown.items.map((item) => item.id)).toEqual(valid.items.map((item) => item.id));
    const { design } = await seededSessions();
    const fallback = await gateway(admin).sessionRegistrations(
      design.id,
      new URLSearchParams({ sort: "-bogus" }),
    );
    const byDefault = await gateway(admin).sessionRegistrations(design.id, new URLSearchParams());
    expect(fallback.items.map((item) => item.id)).toEqual(byDefault.items.map((item) => item.id));
  });
});

describe("seed", () => {
  // Guards the demo data: every history must read as a believable timeline.
  it("keeps histories chronological and sessions within capacity at every moment", () => {
    gateway(null);
    const { events, sessions } = m.management;
    const statusAt = (registration: StoredRegistration, at: string) =>
      registration.history.find((change) => change.at <= at)?.to;
    // Histories are stored newest first.
    const chronological = (moments: string[]) =>
      [...moments].reverse().join() === [...moments].sort().join();
    for (const event of events) {
      expect(chronological(event.history.map((change) => change.at)), event.name).toBe(true);
      const published = event.history.find((change) => change.to === "Published")?.at;
      const closed = event.history.find((change) =>
        ["RegistrationClosed", "Cancelled"].includes(change.to),
      )?.at;
      if (event.status === "Completed")
        expect(event.history[0].at >= event.endAt, event.name).toBe(true);
      for (const session of sessions.filter((item) => item.eventId === event.id)) {
        const own = m.store.registrations.filter((item) => item.sessionId === session.id);
        for (const at of own.flatMap((item) => item.history.map((change) => change.at))) {
          const held = own.filter((item) =>
            ["Confirmed", "Attended"].includes(statusAt(item, at) ?? ""),
          ).length;
          expect(held, `${session.title} @ ${at}`).toBeLessThanOrEqual(session.capacity);
        }
        for (const item of own) {
          expect(chronological(item.history.map((change) => change.at)), item.code).toBe(true);
          expect(!!published && item.registeredAt >= published, item.code).toBe(true);
          if (closed) expect(item.registeredAt <= closed, item.code).toBe(true);
          if (item.history[0].note === "Sự kiện bị hủy") expect(item.history[0].at).toBe(closed);
        }
      }
    }
  });
});
