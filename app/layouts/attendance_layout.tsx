import { Outlet } from "react-router";
import ManagementShell from "../components/sharedcomponents/ManagementShell";
import { attendanceContext, noStore } from "../attendance/route.server";
import type { Route } from "./+types/attendance_layout";
import "../assets/management.css";
import "../assets/attendance.css";

export const headers = noStore;

export async function loader({ request, url }: Route.LoaderArgs) {
  const { user, role, home } = await attendanceContext(request, url);
  return { name: user.fullName, role, home };
}

export default function AttendanceLayout({ loaderData }: Route.ComponentProps) {
  const { name, role, home } = loaderData;
  const title = role === "Staff" ? "Phiên điểm danh" : "Phiên của tôi";
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(-2)
    .map((word) => word[0]?.toUpperCase())
    .join("");
  return (
    <ManagementShell
      home={home}
      entries={[[home, title, "calendar"]]}
      navLabel={"Menu " + role}
      drawerLabel={"Menu " + role}
      account={{ name, initials, role }}
    >
      <Outlet />
    </ManagementShell>
  );
}
