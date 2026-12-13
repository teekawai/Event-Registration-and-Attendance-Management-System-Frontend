import { Form, Link, NavLink, Outlet, useLocation, useNavigation } from "react-router";
import { homeFor } from "../auth/auth";
import { currentSession, rolesOf, sessionUnverifiedMessage } from "../auth/session.server";
import type { Route } from "./+types/public_layout";
import "../assets/management.css";
import "../assets/public.css";
import "../assets/outcomes.css";

// Guests may browse; the header lists the entries of every role of the account (FR-CM-05).
// A session that expired (FR-CM-02) or could not be verified shows a notice and the guest header.
export async function loader({ request }: Route.LoaderArgs) {
  const { user, expired, unverified } = await currentSession(request);
  const notice = unverified
    ? sessionUnverifiedMessage
    : expired
      ? "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại."
      : null;
  if (!user) return { user: null, notice };
  const roles = rolesOf(user);
  return { user: { fullName: user.fullName, roles, home: homeFor(roles) }, notice };
}

export function headers() {
  return { "Cache-Control": "no-store" };
}

export default function PublicLayout({ loaderData }: Route.ComponentProps) {
  const { user, notice } = loaderData;
  const location = useLocation();
  const busy = useNavigation().state === "loading";
  const roles = user?.roles ?? [];
  const participant = roles.includes("Participant");
  const management = roles.includes("Admin") || roles.includes("Organiser");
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
            {roles.includes("Staff") && <NavLink to="/staff/sessions">Phiên điểm danh</NavLink>}
            {roles.includes("Speaker") && <NavLink to="/speaker/sessions">Phiên của tôi</NavLink>}
          </nav>
          <div className="pb-account">
            {!user ? (
              <Link className="pb-login" to={`/login?returnTo=${returnTo}`}>
                Đăng nhập
              </Link>
            ) : (
              <>
                {management ? (
                  <Link className="pb-login" to={user.home}>
                    Về trang quản trị
                  </Link>
                ) : (
                  <span className="pb-user" title={user.fullName}>
                    {user.fullName}
                  </span>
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
        {notice && (
          <p className="mg-error" role="status">
            {notice}
          </p>
        )}
        <Outlet />
      </main>
    </div>
  );
}
