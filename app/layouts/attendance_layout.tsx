import { Outlet } from "react-router";
import ManagementShell, { type ShellEntry } from "../components/sharedcomponents/ManagementShell";
import { attendanceContext, noStore } from "../attendance/route.server";
import common from "../i18n/messages/common";
import { useT } from "../i18n/useT";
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
  const t = useT(common);
  // FR-CM-05: one menu with the entries of every role of the account.
  const entries: ShellEntry[] = [
    ...(roles.includes("Staff")
      ? [["/staff/sessions", t.attendanceSessions, "calendar"] as const]
      : []),
    ...(roles.includes("Speaker")
      ? [["/speaker/sessions", t.mySessions, "calendar"] as const]
      : []),
    ...(roles.includes("Participant")
      ? ([
          ["/events", t.events, "list"],
          ["/me/registrations", t.myRegistrations, "list"],
          ["/me/certificates", t.myCertificates, "list"],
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
      navLabel={t.menuOf(role)}
      drawerLabel={t.menuOf(role)}
      account={{ name, initials, role }}
    >
      <Outlet />
    </ManagementShell>
  );
}
