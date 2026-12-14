import { describe, expect, it, vi } from "vitest";
import { ManagementError } from "../management/contracts";

vi.mock("../auth/session.server", () => ({ requireRole: vi.fn() }));
vi.mock("./gateway.server", () => ({ attendanceGateway: vi.fn() }));

const { attendanceRegion } = await import("./route.server");

describe("attendanceRegion", () => {
  it("returns the value of a successful read", async () => {
    await expect(attendanceRegion(Promise.resolve(5), "/staff/sessions")).resolves.toEqual({
      value: 5,
      failed: false,
    });
  });

  it("rethrows a Response such as the redirect of an expired session", async () => {
    const redirect = new Response(null, { status: 302, headers: { Location: "/login" } });
    await expect(attendanceRegion(Promise.reject(redirect), "/staff/sessions")).rejects.toBe(
      redirect,
    );
  });

  it("leaves the page for 403 and 404 but keeps the region for other API errors", async () => {
    await expect(
      attendanceRegion(Promise.reject(new ManagementError(403, "x")), "/staff/sessions"),
    ).rejects.toMatchObject({ status: 302 });
    await expect(
      attendanceRegion(Promise.reject(new ManagementError(404, "x")), "/staff/sessions"),
    ).rejects.toMatchObject({ status: 404 });
    await expect(
      attendanceRegion(Promise.reject(new ManagementError(503, "x", {}, "NETWORK_ERROR")), "/s"),
    ).resolves.toEqual({ value: null, failed: true });
  });
});
