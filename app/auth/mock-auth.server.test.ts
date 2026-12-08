import type * as Crypto from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type * as Auth from "./mock-auth.server";

// Password hashing cost is irrelevant here; react-router cookies are not exercised.
vi.mock("node:crypto", async (importOriginal) => {
  const crypto = await importOriginal<typeof Crypto>();
  const scryptSync = (password: string, salt: string) =>
    crypto
      .createHash("sha512")
      .update(salt + password)
      .digest();
  return { ...crypto, scryptSync };
});
vi.mock("react-router", () => ({
  createCookie: () => ({ parse: async () => null, serialize: async () => "" }),
  redirect: (url: string) => new Response(null, { status: 302, headers: { Location: url } }),
}));

let auth: typeof Auth;
beforeEach(async () => {
  vi.resetModules();
  auth = await import("./mock-auth.server");
});

describe("seeded Participant accounts", () => {
  it("sign in with the demo password", () => {
    expect(auth.authenticate("participant1@sevent.local", "participant123")).toEqual({
      email: "participant1@sevent.local",
      fullName: "Trần Mai",
      role: "Participant",
    });
    expect(auth.authenticate("participant1@sevent.local", "sai-mat-khau")).toBeNull();
  });

  it("stay reserved for registration, before and after seeding", () => {
    expect(
      auth.registerParticipant("participant2@sevent.local", "matkhau123", "Khách", ""),
    ).toBeNull();
    auth.seedMockParticipants();
    expect(
      auth.registerParticipant("participant1@sevent.local", "matkhau123", "Khách", ""),
    ).toBeNull();
    expect(auth.registerParticipant("khach@example.org", "matkhau123", "Khách", "")).toMatchObject({
      role: "Participant",
    });
  });
});
