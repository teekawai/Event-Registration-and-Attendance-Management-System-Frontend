import { Link } from "react-router";
import attendance from "../../i18n/messages/attendance";
import { useT } from "../../i18n/useT";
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
  const t = useT(attendance);
  return (
    <>
      <header className="mg-heading">
        <div>
          <h1>{staff ? t.staffHeading : t.speakerHeading}</h1>
          <p>{staff ? t.staffIntro : t.speakerIntro}</p>
        </div>
      </header>
      {denied && (
        <p className="mg-error" role="alert">
          {t.accessLost}
        </p>
      )}
      {sessions.length ? (
        <ul className="at-session-list">
          {sessions.map((session) => {
            const timing =
              now > Date.parse(session.endAt)
                ? t.ended
                : now < Date.parse(session.startAt)
                  ? t.upcoming
                  : t.ongoing;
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
                    <p>{t.registrationCount(session.registrationCount)}</p>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mg-card">
          {staff ? (hasAssignment ? t.noSessions : t.noEventAssigned) : t.noSpeakerSessions}
        </p>
      )}
    </>
  );
}
