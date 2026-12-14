import { Outlet } from "react-router";
import ManagementShell, { type ShellEntry } from "../components/sharedcomponents/ManagementShell";
import { attendanceContext, noStore } from "../attendance/route.server";
import type { Route } from "./+types/attendance_layout";
import "../assets/management.css";
import "../assets/attendance.css";

export const headers = noStore;

export async function loader({ request, url }: Route.LoaderArgs) {
  const { user, role, home } = await attendanceContext(request, url);
  return { name: user.fullName, role, home, roles: user.roles ?? [role] };
}

export default function AttendanceLayout({ loaderData }: Route.ComponentProps) {
  const { name, role, home, roles } = loaderData;
  // FR-CM-05: one menu with the entries of every role of the account.
  const entries: ShellEntry[] = [
    ...(roles.includes("Staff")
      ? [["/staff/sessions", "Phiên điểm danh", "calendar"] as const]
      : []),
    ...(roles.includes("Speaker")
      ? [["/speaker/sessions", "Phiên của tôi", "calendar"] as const]
      : []),
    ...(roles.includes("Participant")
      ? ([
          ["/events", "Sự kiện", "list"],
          ["/me/registrations", "Đăng ký của tôi", "list"],
          ["/me/certificates", "Chứng nhận của tôi", "list"],
        ] as const)
      : []),
  ];
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(-2)
    .map((word) => word[0]?.toUpperCase())
    .join("");
  return (
    <ManagementShell
      home={home}
      entries={entries}
      navLabel={"Menu " + role}
      drawerLabel={"Menu " + role}
      account={{ name, initials, role }}
    >
      <Outlet />
    </ManagementShell>
  );
}
