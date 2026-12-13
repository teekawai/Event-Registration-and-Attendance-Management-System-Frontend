import { attendanceContext, noStore } from "../attendance/route.server";
import AttendanceSessionsMain from "../components/attendance/AttendanceSessionsMain";
import type { Route } from "./+types/attendance-sessions";

export const headers = noStore;
export const meta = ({ loaderData }: Route.MetaArgs) => [
  { title: (loaderData?.role === "Staff" ? "Phiên điểm danh" : "Phiên của tôi") + " | SEvent" },
];

export async function loader({ request, url }: Route.LoaderArgs) {
  const { role, home, gateway } = await attendanceContext(request, url);
  return {
    role,
    home,
    ...(await gateway.list()),
    now: Date.now(),
    denied: url.searchParams.get("access") === "denied",
  };
}

export default function AttendanceSessions({ loaderData }: Route.ComponentProps) {
  return <AttendanceSessionsMain {...loaderData} />;
}
