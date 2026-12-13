import { Form, Link, NavLink, Outlet, useLocation, useNavigation } from "react-router";
import { roleHome } from "../auth/auth";
import { currentSession } from "../auth/mock-auth.server";
import type { Route } from "./+types/public_layout";
import "../assets/management.css";
import "../assets/public.css";
import "../assets/outcomes.css";

// Guests may browse; the header adapts to the signed-in role.
export async function loader({ request }: Route.LoaderArgs) {
  const { user } = await currentSession(request);
  return { user: user && { fullName: user.fullName, role: user.role, home: roleHome[user.role] } };
}

export function headers() {
  return { "Cache-Control": "no-store" };
}

export default function PublicLayout({ loaderData }: Route.ComponentProps) {
  const { user } = loaderData;
  const location = useLocation();
  const busy = useNavigation().state === "loading";
  const participant = user?.role === "Participant";
  const returnTo = encodeURIComponent(location.pathname + location.search);
  return (
    <div className="pb-shell">
      <a className="mg-skip" href="#pb-main">
        Bỏ qua menu
      </a>
      <header className="pb-header">
        <div className="pb-header-inner">
          <Link to="/events" className="mg-brand">
            <span aria-hidden="true">S</span>
            <b>SEvent</b>
          </Link>
          <nav className="pb-nav" aria-label="Điều hướng chính">
            <NavLink to="/events">Sự kiện</NavLink>
            {participant && <NavLink to="/me/registrations">Đăng ký của tôi</NavLink>}
            {participant && <NavLink to="/me/certificates">Chứng nhận của tôi</NavLink>}
          </nav>
          <div className="pb-account">
            {!user ? (
              <Link className="pb-login" to={`/login?returnTo=${returnTo}`}>
                Đăng nhập
              </Link>
            ) : (
              <>
                {participant ? (
                  <span className="pb-user" title={user.fullName}>
                    {user.fullName}
                  </span>
                ) : (
                  <Link className="pb-login" to={user.home}>
                    Về trang {user.role}
                  </Link>
                )}
                <Form method="post" action="/logout">
                  <button type="submit" className="pb-logout">
                    Đăng xuất
                  </button>
                </Form>
              </>
            )}
          </div>
        </div>
      </header>
      <main id="pb-main" tabIndex={-1} className="mg-main pb-main" aria-busy={busy}>
        <Outlet />
      </main>
    </div>
  );
}
