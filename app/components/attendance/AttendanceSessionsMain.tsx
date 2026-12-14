import { Link } from "react-router";
import { displayDate } from "../../management/contracts";
import type { AttendanceList, AttendanceRole } from "../../attendance/contracts";
import AttendanceTotals from "./AttendanceTotals";

export default function AttendanceSessionsMain({
  role,
  home,
  now,
  denied,
  hasAssignment,
  sessions,
}: AttendanceList & { role: AttendanceRole; home: string; now: number; denied: boolean }) {
  const staff = role === "Staff";
  return (
    <>
      <header className="mg-heading">
        <div>
          <h1>{staff ? "Phiên điểm danh" : "Phiên của tôi"}</h1>
          <p>
            {staff
              ? "Chọn phiên để ghi nhận người tham dự."
              : "Theo dõi người tham dự ở các phiên bạn trình bày."}
          </p>
        </div>
      </header>
      {denied && (
        <p className="mg-error" role="alert">
          Bạn không còn quyền truy cập phiên đã chọn.
        </p>
      )}
      {sessions.length ? (
        <ul className="at-session-list">
          {sessions.map((session) => {
            const timing =
              now > Date.parse(session.endAt)
                ? "Đã kết thúc"
                : now < Date.parse(session.startAt)
                  ? "Sắp tới"
                  : "Đang diễn ra";
            return (
              <li key={session.id}>
                <Link to={home + "/" + session.id} className="mg-card at-session-link">
                  <div className="at-session-title">
                    <h2>{session.title}</h2>
                    <span>{timing}</span>
                  </div>
                  <p>{session.eventName}</p>
                  <p>
                    {displayDate(session.startAt)} – {displayDate(session.endAt)} (VN) ·{" "}
                    {session.venueName}
                  </p>
                  {staff ? (
                    session.summary && <AttendanceTotals summary={session.summary} compact />
                  ) : (
                    <p>{session.registrationCount} lượt đăng ký</p>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mg-card">
          {staff
            ? hasAssignment
              ? "Chưa có phiên điểm danh."
              : "Bạn chưa được gán vào sự kiện nào."
            : "Bạn chưa được phân công phiên nào."}
        </p>
      )}
    </>
  );
}
