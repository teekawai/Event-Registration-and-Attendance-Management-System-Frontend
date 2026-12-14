import { emailPattern } from "../auth/auth";
import type { Page, Status } from "../management/contracts";
import type { SessionRegistration } from "../registration/contracts";

export type AttendanceRole = "Staff" | "Speaker";
export type AttendanceSummary = {
  capacity: number;
  attended: number;
  absent: number;
  confirmed: number;
  waitlisted: number;
  cancelled: number;
  attendanceRate: number | null;
};
export type AttendanceSession = {
  id: number;
  title: string;
  eventName: string;
  eventStatus: Status;
  venueName: string;
  startAt: string;
  endAt: string;
};
// Counts of the session card (FR-ST-01); Speaker rows carry none (FR-SP-01).
export type AttendanceCounts = Pick<AttendanceSummary, "attended" | "absent" | "confirmed">;
export type AttendanceList = {
  hasAssignment: boolean;
  sessions: (AttendanceSession & { summary: AttendanceCounts | null; registrationCount: number })[];
};
export type CheckInResult = { fullName: string; checkInAt: string; alreadyAttended: boolean };

export interface AttendanceGateway {
  list(): Promise<AttendanceList>;
  session(sessionId: number): Promise<AttendanceSession>;
  summary(sessionId: number): Promise<AttendanceSummary>;
  people(sessionId: number, query: URLSearchParams): Promise<Page<SessionRegistration>>;
  checkIn(sessionId: number, keyword: string, note?: string): Promise<CheckInResult>;
  finalize(sessionId: number): Promise<{ markedAbsent: number }>;
}

export const checkInLead = 30 * 60_000;
export const keywordError = "Nhập mã đăng ký 8 ký tự hoặc email hợp lệ.";

export function validKeyword(value: string) {
  return /^[a-z0-9]{8}$/i.test(value) || (value.length <= 255 && emailPattern.test(value));
}
