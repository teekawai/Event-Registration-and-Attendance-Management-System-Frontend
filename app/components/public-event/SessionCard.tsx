import { useEffect, useRef, useState } from "react";
import { Link, useFetcher, useRevalidator } from "react-router";
import type { Role } from "../../auth/auth";
import common from "../../i18n/messages/common";
import publicText from "../../i18n/messages/public";
import { useT } from "../../i18n/useT";
import type { PublicSession, RegisterResult } from "../../registration/contracts";
import { vnTimeRange } from "../../registration/format";
import type { ActionFeedback } from "../sharedcomponents/ManagementUI";
import RegistrationBadge from "../sharedcomponents/RegistrationBadge";

type RegisterFeedback = ActionFeedback & { result?: RegisterResult };

function MyRegistrationsLink() {
  const c = useT(common);
  return (
    <Link className="mg-link" to="/me/registrations">
      {c.myRegistrations}
    </Link>
  );
}

// 409 ALREADY_REGISTERED: point straight at "My registrations" — focused, so one Enter opens it.
function AlreadyRegistered() {
  const t = useT(publicText);
  const c = useT(common);
  const link = useRef<HTMLAnchorElement>(null);
  useEffect(() => link.current?.focus(), []);
  return (
    <div className="mg-error pb-already">
      <span>{t.alreadyRegistered}</span>
      <Link ref={link} className="mg-btn mg-primary" to="/me/registrations">
        {c.myRegistrations}
      </Link>
    </div>
  );
}

function Result({ feedback }: { feedback: RegisterFeedback }) {
  const t = useT(publicText);
  const { result } = feedback;
  if (feedback.code === "ALREADY_REGISTERED") return <AlreadyRegistered />;
  if (result?.status === "Confirmed") {
    return (
      <p className="mg-success">
        {t.confirmed}
        {result.sessionTitle && ` · ${result.sessionTitle}`} · {t.code}{" "}
        <strong className="pb-code-inline">{result.code}</strong>. <MyRegistrationsLink />
      </p>
    );
  }
  if (result) {
    return (
      <p className="mg-success pb-waitlisted">
        {t.waitlistedAt(result.waitlistPosition)} <MyRegistrationsLink />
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
  const t = useT(publicText);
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
  const label = full ? t.joinWaitlist : t.register;

  let action;
  if (mine) {
    action = (
      <div className="pb-mine">
        <RegistrationBadge status={mine.status} position={mine.waitlistPosition} />
        <span>
          {t.code} <strong className="pb-code-inline">{mine.code}</strong>
        </span>
        <MyRegistrationsLink />
      </div>
    );
  } else if (role && role !== "Participant") {
    action = <p className="pb-note">{t.onlyParticipants}</p>;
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
          {t.loginToRegister}
        </Link>
        {full && <p className="pb-note">{t.fullWaitlistNote}</p>}
      </>
    );
  } else {
    action = (
      <fetcher.Form method="post">
        <input type="hidden" name="sessionId" value={session.id} />
        <button type="submit" className="mg-btn mg-primary" disabled={locked}>
          {busy ? t.sending : label}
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
        {full ? t.full : t.seatsLeft(session.seatsLeft)} · {t.waitlistCount(session.waitlistCount)}
      </p>
      <div className="pb-session-action">{action}</div>
      <div className="pb-session-result" aria-live="polite" ref={result} tabIndex={-1}>
        {feedback && <Result feedback={feedback} />}
      </div>
    </li>
  );
}
