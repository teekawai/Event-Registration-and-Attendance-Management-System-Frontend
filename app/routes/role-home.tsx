import { Form, Link } from "react-router";
import { roleHome, type Role } from "../auth/auth";
import { currentSession, requireRole } from "../auth/mock-auth.server";
import { displayDate, type AssignedSession } from "../management/contracts";
import { managementGateway } from "../management/gateway.server";
import type { Route } from "./+types/role-home";

const headings: Record<Role, string> = {
  Admin: "Quản trị",
  Organiser: "Sự kiện của tôi",
  Staff: "Phiên điểm danh",
  Speaker: "Phiên của tôi",
  Participant: "Sự kiện",
};

export async function loader({ request, url }: Route.LoaderArgs) {
  const path = url.pathname.toLowerCase().replace(/\/+$/, "");
  const role = (Object.keys(roleHome) as Role[]).find((key) => roleHome[key] === path);
  if (!role) throw new Response(null, { status: 404 });
  if (role !== "Participant") {
    const user = await requireRole(request, url, role);
    const assigned = await managementGateway(user, request).assignedSessions();
    return { role, signedIn: true, assigned };
  }
  const session = await currentSession(request);
  return { role, signedIn: !!session.user, assigned: [] as AssignedSession[] };
}

export function headers() {
  return { "Cache-Control": "no-store" };
}

export function meta({ loaderData }: Route.MetaArgs) {
  return [{ title: loaderData ? headings[loaderData.role] + " | SEvent" : "SEvent" }];
}

export default function RoleHome({ loaderData }: Route.ComponentProps) {
  return (
    <main className="mx-auto max-w-5xl p-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">{headings[loaderData.role]}</h1>
        {loaderData.signedIn ? (
          <Form method="post" action="/logout">
            <button className="underline" type="submit">Đăng xuất</button>
          </Form>
        ) : <Link className="underline" to="/login">Đăng nhập</Link>}
      </header>
      {loaderData.role !== "Participant" && (
        loaderData.assigned.length ? <ul className="mt-6 grid gap-3">
          {loaderData.assigned.map(session => <li key={session.id} className="rounded-lg border p-4">
            <strong>{session.title}</strong><p>{session.eventName}</p><p>{displayDate(session.startAt)} (VN)</p>
          </li>)}
        </ul> : <p className="mt-6">Chưa có phiên được phân công.</p>
      )}
    </main>
  );
}
