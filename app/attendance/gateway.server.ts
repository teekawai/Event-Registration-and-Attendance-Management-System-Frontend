import { dataMode } from "../api/config.server";
import type { Actor } from "../management/contracts";
import { apiAttendance } from "./api.server";
import type { AttendanceGateway } from "./contracts";
import { mockAttendance } from "./mock.server";

// Endpoints #33, #34, #38 and #41–43; `actor.role` is the area in use (Staff or Speaker).
export function attendanceGateway(actor: Actor, _request: Request): AttendanceGateway {
  return dataMode() === "api" ? apiAttendance(actor) : mockAttendance(actor);
}
