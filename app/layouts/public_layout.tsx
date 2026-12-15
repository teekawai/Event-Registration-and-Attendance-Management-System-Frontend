import { Form, Link, NavLink, Outlet, useLocation, useNavigation } from "react-router";
import { homeFor } from "../auth/auth";
import { currentSession, rolesOf } from "../auth/session.server";
import LanguageSwitch from "../components/sharedcomponents/LanguageSwitch";
import { tFor } from "../i18n/lang.server";
import common from "../i18n/messages/common";
import { useT } from "../i18n/useT";
import type { Route } from "./+types/public_layout";
import "../assets/management.css";
import "../assets/public.css";
import "../assets/outcomes.css";

// Guests may browse; the header lists the entries of every role of the account (FR-CM-05).
// A session that expired (FR-CM-02) or could not be verified shows a notice and the guest header.
export async function loader({ request }: Route.LoaderArgs) {
  const { user, expired, unverified } = await currentSession(request);
  const t = tFor(request, common);
  const notice = unverified ? t.sessionUnverified : expired ? t.sessionExpiredNotice : null;
  if (!user) return { user: null, notice };
  const roles = rolesOf(user);
  return { user: { fullName: user.fullName, roles, home: homeFor(roles) }, notice };
}

export function headers() {
  return { "Cache-Control": "no-store" };
}

export default function PublicLayout({ loaderData }: Route.ComponentProps) {
  const { user, notice } = loaderData;
  const t = useT(common);
  const location = useLocation();
  const busy = useNavigation().state === "loading";
  const roles = user?.roles ?? [];
  const participant = roles.includes("Participant");
  const management = roles.includes("Admin") || roles.includes("Organiser");
  const returnTo = encodeURIComponent(location.pathname + location.search);
  return (
    <div className="pb-shell">
      <a className="mg-skip" href="#pb-main">
        {t.skipToContent}
      </a>
      <header className="pb-header">
        <div className="pb-header-inner">
          <Link to="/events" className="mg-brand">
            <span aria-hidden="true">S</span>
            <b>SEvent</b>
          </Link>
          <nav className="pb-nav" aria-label={t.mainNav}>
            <NavLink to="/events">{t.events}</NavLink>
            {participant && <NavLink to="/me/registrations">{t.myRegistrations}</NavLink>}
            {participant && <NavLink to="/me/certificates">{t.myCertificates}</NavLink>}
            {roles.includes("Staff") && (
              <NavLink to="/staff/sessions">{t.attendanceSessions}</NavLink>
            )}
            {roles.includes("Speaker") && <NavLink to="/speaker/sessions">{t.mySessions}</NavLink>}
          </nav>
          <div className="pb-account">
            <LanguageSwitch />
            {!user ? (
              <Link className="pb-login" to={`/login?returnTo=${returnTo}`}>
                {t.login}
              </Link>
            ) : (
              <>
                {management ? (
                  <Link className="pb-login" to={user.home}>
                    {t.toManagement}
                  </Link>
                ) : (
                  <span className="pb-user" title={user.fullName}>
                    {user.fullName}
                  </span>
                )}
                <Form method="post" action="/logout">
                  <button type="submit" className="pb-logout">
                    {t.logout}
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
