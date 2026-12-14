import { useEffect, useRef, useState } from "react";
import { Link, useFetcher, useRevalidator } from "react-router";
import type { Role } from "../../auth/auth";
import type { PublicSession, RegisterResult } from "../../registration/contracts";
import { vnTimeRange } from "../../registration/format";
import type { ActionFeedback } from "../sharedcomponents/ManagementUI";
import RegistrationBadge from "../sharedcomponents/RegistrationBadge";

type RegisterFeedback = ActionFeedback & { result?: RegisterResult };

const myRegistrations = (
  <Link className="mg-link" to="/me/registrations">
    Đăng ký của tôi
  </Link>
);

// 409 ALREADY_REGISTERED: point straight at "Đăng ký của tôi" — focused, so one Enter opens it.
function AlreadyRegistered() {
  const link = useRef<HTMLAnchorElement>(null);
  useEffect(() => link.current?.focus(), []);
  return (
    <div className="mg-error pb-already">
      <span>Bạn đã đăng ký phiên này</span>
      <Link ref={link} className="mg-btn mg-primary" to="/me/registrations">
        Đăng ký của tôi
      </Link>
    </div>
  );
}

function Result({ feedback }: { feedback: RegisterFeedback }) {
  const { result } = feedback;
  if (feedback.code === "ALREADY_REGISTERED") return <AlreadyRegistered />;
  if (result?.status === "Confirmed") {
    return (
      <p className="mg-success">
        Đã xác nhận{result.sessionTitle && ` · ${result.sessionTitle}`} · Mã{" "}
        <strong className="pb-code-inline">{result.code}</strong>. {myRegistrations}
      </p>
    );
  }
  if (result) {
    return (
      <p className="mg-success pb-waitlisted">
        Bạn ở danh sách chờ, số thứ tự {result.waitlistPosition}. {myRegistrations}
      </p>
    );
  }
  return <p className="mg-error">{feedback.message}</p>;
}

export default function SessionCard({
  eventId,
  session,
  role,
  highlighted,
}: {
  eventId: number;
  session: PublicSession;
  role: Role | null;
  highlighted: boolean;
}) {
  const fetcher = useFetcher<RegisterFeedback>({ key: `register-${session.id}` });
  const { revalidate } = useRevalidator();
  const busy = fetcher.state !== "idle";
  const feedback = busy ? undefined : fetcher.data;
  const failed = feedback && !feedback.ok ? feedback : undefined;
  // Failed actions do not revalidate by default: re-read the session, and keep its button
  // locked until that fresh data has arrived.
  const [refreshed, setRefreshed] = useState<RegisterFeedback>();
  useEffect(() => {
    if (failed) void revalidate().finally(() => setRefreshed(failed));
  }, [failed, revalidate]);
  const locked = busy || (failed !== undefined && refreshed !== failed);
  // On success the button is replaced by the badge; move focus to the announced result.
  const result = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (feedback?.ok) result.current?.focus();
  }, [feedback]);

  const full = session.seatsLeft === 0;
  const mine = session.myRegistration;
  const speakers = session.speakers.map((speaker) =>
    speaker.organization ? `${speaker.fullName} – ${speaker.organization}` : speaker.fullName,
  );
  const titleId = `session-${session.id}-title`;
  const returnTo = encodeURIComponent(`/events/${eventId}?session=${session.id}`);
  const label = full ? "Vào danh sách chờ" : "Đăng ký";

  let action;
  if (mine) {
    action = (
      <div className="pb-mine">
        <RegistrationBadge status={mine.status} position={mine.waitlistPosition} />
        <span>
          Mã <strong className="pb-code-inline">{mine.code}</strong>
        </span>
        {myRegistrations}
      </div>
    );
  } else if (role && role !== "Participant") {
    action = <p className="pb-note">Chỉ người tham dự được đăng ký</p>;
  } else if (!session.registrationOpen) {
    action = (
      <>
        <button type="button" className="mg-btn mg-primary" disabled>
          {label}
        </button>
        <p className="pb-note">{session.closedReason}</p>
      </>
    );
  } else if (!role) {
    action = (
      <>
        <Link className="mg-btn mg-primary" to={`/login?returnTo=${returnTo}`}>
          Đăng nhập để đăng ký
        </Link>
        {full && <p className="pb-note">Phiên đã đầy, bạn sẽ vào danh sách chờ</p>}
      </>
    );
  } else {
    action = (
      <fetcher.Form method="post">
        <input type="hidden" name="sessionId" value={session.id} />
        <button type="submit" className="mg-btn mg-primary" disabled={locked}>
          {busy ? "Đang gửi…" : label}
        </button>
      </fetcher.Form>
    );
  }

  return (
    <li
      id={`session-${session.id}`}
      className={"pb-session" + (highlighted ? " pb-session-target" : "")}
      aria-labelledby={titleId}
    >
      <div>
        <h3 id={titleId} tabIndex={-1} data-focus>
          {session.title}
        </h3>
        <p className="pb-muted">
          {[vnTimeRange(session.startAt, session.endAt), session.venueName, ...speakers].join(
            " · ",
          )}
        </p>
      </div>
      <p className="pb-session-seats">
        {full ? "Hết chỗ" : `Còn ${session.seatsLeft} chỗ`} · {session.waitlistCount} người chờ
      </p>
      <div className="pb-session-action">{action}</div>
      <div className="pb-session-result" aria-live="polite" ref={result} tabIndex={-1}>
        {feedback && <Result feedback={feedback} />}
      </div>
    </li>
  );
}
