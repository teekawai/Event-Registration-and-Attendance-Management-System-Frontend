import { Link, Outlet } from "react-router";
import LanguageSwitch from "../components/sharedcomponents/LanguageSwitch";
import common from "../i18n/messages/common";
import { useT } from "../i18n/useT";
import "../assets/auth.css";

export default function AuthLayout() {
  const t = useT(common);
  return (
    <main className="auth-page">
      <div className="auth-shell">
        <section className="auth-column">
          <div className="auth-top">
            <Link to="/events" className="auth-brand"><span aria-hidden="true">S</span> SEvent</Link>
            <LanguageSwitch />
          </div>
          <Outlet />
          <footer className="auth-footer">© SEvent</footer>
        </section>
        <aside className="auth-panel">
          <div className="auth-panel-content">
            <h2>{t.authHeading}</h2>
            <p>{t.authIntro}</p>
            <div className="auth-art" aria-hidden="true">
              <div className="auth-art-chart">
                <strong>{t.authChartTitle}</strong>
                <div className="auth-art-bars">
                  {[36, 61, 47, 75, 58, 92, 70].map((height) => (
                    <span key={height} style={{ height: height + "%" }} />
                  ))}
                </div>
              </div>
              <div className="auth-art-card"><span>{t.authUpcoming}</span><strong>08</strong></div>
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}
