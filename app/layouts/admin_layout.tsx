import { useRef } from "react";
import { Form, Link, NavLink, Outlet, useNavigation } from "react-router";
import { requireRole } from "../auth/mock-auth.server";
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
  const drawer = useRef<HTMLDialogElement>(null);
  const busy = useNavigation().state === "loading";
  function menu(drawerMode = false) {
    return (
      <>
        <Link to="/admin/events" className="mg-brand" onClick={drawerMode ? () => drawer.current?.close() : undefined}>
          <span aria-hidden="true">S</span><b>SEvent</b>
        </Link>
        <nav className="mg-nav" aria-label="Quản trị">
          {entries.map(([to, label, icon]) => (
            <NavLink key={to} to={to} aria-label={label} title={label} onClick={drawerMode ? () => drawer.current?.close() : undefined}>
              <i className={"mg-icon mg-icon-" + icon} aria-hidden="true" /><span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="mg-account">
          <span className="mg-avatar" aria-hidden="true">AD</span>
          <div><strong>{loaderData.fullName === "Admin" ? "Quản trị viên" : loaderData.fullName}</strong>
            <Form method="post" action="/logout"><button type="submit">Đăng xuất</button></Form>
          </div>
        </div>
      </>
    );
  }
  return (
    <div className="mg-shell">
      <a className="mg-skip" href="#mg-main">Bỏ qua menu</a>
      <aside className="mg-sidebar">
        <button type="button" className="mg-open" aria-label="Mở menu" onClick={() => drawer.current?.showModal()}>☰</button>
        {menu()}
      </aside>
      <header className="mg-mobile"><button type="button" aria-label="Mở menu" onClick={() => drawer.current?.showModal()}>☰</button><b>SEvent</b></header>
      <dialog ref={drawer} className="mg-drawer" aria-label="Menu quản trị"
        onClick={event => { if (event.target === event.currentTarget) drawer.current?.close(); }}>
        <div className="mg-drawer-inner">
          <button type="button" className="mg-close" aria-label="Đóng menu" onClick={() => drawer.current?.close()}>×</button>
          {menu(true)}
        </div>
      </dialog>
      <main id="mg-main" tabIndex={-1} className="mg-main" aria-busy={busy}><Outlet /></main>
    </div>
  );
}
