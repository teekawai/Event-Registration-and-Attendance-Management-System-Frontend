import { Outlet } from "react-router";
import { requireRole } from "../auth/session.server";
import ManagementShell from "../components/sharedcomponents/ManagementShell";
import common from "../i18n/messages/common";
import { useT } from "../i18n/useT";
import type { Route } from "./+types/admin_layout";
import "../assets/management.css";

export async function loader({ request, url }: Route.LoaderArgs) {
  const user = await requireRole(request, url, "Admin");
  return { fullName: user.fullName };
}

export function headers() {
  return { "Cache-Control": "no-store" };
}

export default function AdminLayout({ loaderData }: Route.ComponentProps) {
  const t = useT(common);
  const name = loaderData.fullName === "Admin" ? t.administrator : loaderData.fullName;
  const entries = [
    ["/admin/events", t.events, "calendar"],
    ["/admin/users", t.users, "user"],
    ["/admin/categories", t.categories, "list"],
    ["/admin/venues", t.venues, "pin"],
    ["/admin/dashboard", t.statistics, "chart"],
  ] as const;
  return (
    <ManagementShell home="/admin/events" entries={entries} navLabel={t.adminNav} drawerLabel={t.adminMenu}
      account={{ name, initials: "AD" }}>
      <Outlet />
    </ManagementShell>
  );
}
