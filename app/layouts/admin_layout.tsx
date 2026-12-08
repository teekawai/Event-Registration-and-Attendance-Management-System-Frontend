import { Outlet } from "react-router";
import { requireRole } from "../auth/mock-auth.server";
import ManagementShell from "../components/sharedcomponents/ManagementShell";
import type { Route } from "./+types/admin_layout";
import "../assets/management.css";

const entries = [
  ["/admin/events", "Sự kiện", "calendar"],
  ["/admin/users", "Người dùng", "user"],
  ["/admin/categories", "Loại sự kiện", "list"],
  ["/admin/venues", "Địa điểm", "pin"],
  ["/admin/dashboard", "Thống kê", "chart"],
] as const;

export async function loader({ request, url }: Route.LoaderArgs) {
  const user = await requireRole(request, url, "Admin");
  return { fullName: user.fullName };
}

export function headers() {
  return { "Cache-Control": "no-store" };
}

export default function AdminLayout({ loaderData }: Route.ComponentProps) {
  const name = loaderData.fullName === "Admin" ? "Quản trị viên" : loaderData.fullName;
  return (
    <ManagementShell home="/admin/events" entries={entries} navLabel="Quản trị" drawerLabel="Menu quản trị"
      account={{ name, initials: "AD" }}>
      <Outlet />
    </ManagementShell>
  );
}
