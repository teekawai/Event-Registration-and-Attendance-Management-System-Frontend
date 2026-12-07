import { Outlet } from "react-router";
import "../assets/auth.css";

export default function AuthLayout() {
  return (
    <main className="auth-page">
      <div className="auth-shell">
        <section className="auth-column">
          <div className="auth-brand"><span aria-hidden="true">S</span> SEvent</div>
          <Outlet />
          <footer className="auth-footer">© SEvent</footer>
        </section>
        <aside className="auth-panel">
          <div className="auth-panel-content">
            <h2>Sự kiện và phiên tham dự trong cùng một nơi.</h2>
            <p>Khám phá lịch sự kiện và theo dõi đăng ký của bạn.</p>
            <div className="auth-art" aria-hidden="true">
              <div className="auth-art-chart">
                <strong>Lượt đăng ký theo phiên</strong>
                <div className="auth-art-bars">
                  {[36, 61, 47, 75, 58, 92, 70].map((height) => (
                    <span key={height} style={{ height: height + "%" }} />
                  ))}
                </div>
              </div>
              <div className="auth-art-card"><span>Phiên sắp tới</span><strong>08</strong></div>
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}
