import { Outlet } from "react-router";
import { requireRole } from "../auth/session.server";
import ManagementShell from "../components/sharedcomponents/ManagementShell";
import common from "../i18n/messages/common";
import { useT } from "../i18n/useT";
import type { Route } from "./+types/organiser_layout";
import "../assets/management.css";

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
  const t = useT(common);
  const entries = [["/organiser/events", t.myEvents, "calendar"]] as const;
  return (
    <ManagementShell home="/organiser/events" entries={entries} navLabel={t.menuOf("Organiser")} drawerLabel={t.menuOf("Organiser")}
      account={{ name: loaderData.fullName, initials: initials(loaderData.fullName), role: "Organiser" }}>
      <Outlet />
    </ManagementShell>
  );
}
