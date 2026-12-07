import { Form, Link, Outlet } from "react-router";
import { requireRole } from "../auth/mock-auth.server";
import type { Route } from "./+types/organiser_layout";
import "../assets/management.css";

export async function loader({ request, url }: Route.LoaderArgs) {
  await requireRole(request, url, "Organiser");
  return null;
}

export function headers() {
  return { "Cache-Control": "no-store" };
}

export default function OrganiserLayout() {
  return (
    <div className="mg-organiser">
      <header className="mg-organiser-bar">
        <Link to="/organiser/events" className="mg-brand"><span aria-hidden="true">S</span><b>SEvent</b></Link>
        <Form method="post" action="/logout"><button type="submit" className="mg-btn">Đăng xuất</button></Form>
      </header>
      <main className="mg-main"><Outlet /></main>
    </div>
  );
}
