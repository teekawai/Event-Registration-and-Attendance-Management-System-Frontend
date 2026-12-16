import { attendanceContext, noStore } from "../attendance/route.server";
import AttendanceSessionsMain from "../components/attendance/AttendanceSessionsMain";
import RouteError from "../components/sharedcomponents/RouteError";
import attendance from "../i18n/messages/attendance";
import { metaT } from "../i18n/meta";
import { loadManagement } from "../management/route.server";
import type { Route } from "./+types/attendance-sessions";

export const headers = noStore;
export const meta = ({ loaderData, matches }: Route.MetaArgs) => {
  const t = metaT(matches, attendance);
  return [{ title: loaderData?.role === "Staff" ? t.staffTitle : t.speakerTitle }];
};

// #33/#34 can answer 403, 500 or 503: 403 goes to /403, the rest keeps the layout with a message.
export function loader({ request, url }: Route.LoaderArgs) {
  return loadManagement(async () => {
    const { role, home, gateway } = await attendanceContext(request, url);
    return {
      role,
      home,
      ...(await gateway.list()),
      now: Date.now(),
      denied: url.searchParams.get("access") === "denied",
    };
  });
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  return (
    <div className="mg-card">
      <RouteError error={error} />
    </div>
  );
}

export default function AttendanceSessions({ loaderData }: Route.ComponentProps) {
  return <AttendanceSessionsMain {...loaderData} />;
}
