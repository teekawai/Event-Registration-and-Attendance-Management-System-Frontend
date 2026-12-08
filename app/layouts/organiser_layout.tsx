import { Outlet } from "react-router";
import { requireRole } from "../auth/mock-auth.server";
import ManagementShell from "../components/sharedcomponents/ManagementShell";
import type { Route } from "./+types/organiser_layout";
import "../assets/management.css";

const entries = [["/organiser/events", "Sự kiện của tôi", "calendar"]] as const;

export async function loader({ request, url }: Route.LoaderArgs) {
  const user = await requireRole(request, url, "Organiser");
  return { fullName: user.fullName };
}

export function headers() {
  return { "Cache-Control": "no-store" };
}

// Initials of the last two words: "Nguyễn Minh An" → "MA".
const initials = (name: string) =>
  name.trim().split(/\s+/).slice(-2).map(word => word[0]?.toUpperCase()).join("") || "OR";

export default function OrganiserLayout({ loaderData }: Route.ComponentProps) {
  return (
    <ManagementShell home="/organiser/events" entries={entries} navLabel="Menu Organiser" drawerLabel="Menu Organiser"
      account={{ name: loaderData.fullName, initials: initials(loaderData.fullName), role: "Organiser" }}>
      <Outlet />
    </ManagementShell>
  );
}
