import type { Actor } from "../management/contracts";
import type { AttendanceGateway } from "./contracts";
import { mockAttendance } from "./mock.server";

/** Replace the mock with an API adapter here when endpoints #33, #34, #38 and #41–43 are confirmed. */
export function attendanceGateway(actor: Actor, _request: Request): AttendanceGateway {
  return mockAttendance(actor);
}
