import { redirect } from "react-router";
import { requireRole } from "../auth/session.server";
import { ManagementError } from "../management/contracts";
import type { AttendanceRole } from "./contracts";
import { attendanceGateway } from "./gateway.server";

export const noStore = () => ({ "Cache-Control": "no-store" });
export const attendanceHome = (role: AttendanceRole) =>
  role === "Staff" ? "/staff/sessions" : "/speaker/sessions";

export async function attendanceContext(request: Request, url: URL) {
  const role: AttendanceRole = /^\/staff(?:\/|$)/i.test(url.pathname) ? "Staff" : "Speaker";
  const user = await requireRole(request, url, role);
  return { user, role, home: attendanceHome(role), gateway: attendanceGateway(user, request) };
}

export function attendanceReadError(error: unknown, home: string): never {
  if (error instanceof ManagementError) {
    if (error.status === 403) throw redirect(home + "?access=denied");
    throw new Response(error.message, {
      status: error.status,
      statusText: error.status === 404 ? "Not Found" : undefined,
    });
  }
  throw error;
}

export async function attendanceRegion<T>(work: Promise<T>, home: string) {
  try {
    return { value: await work, failed: false as const };
  } catch (error) {
    // Redirects (e.g. the session could not be refreshed) must reach the router.
    if (error instanceof Response) throw error;
    if (error instanceof ManagementError && (error.status === 403 || error.status === 404)) {
      return attendanceReadError(error, home);
    }
    return { value: null, failed: true as const };
  }
}
