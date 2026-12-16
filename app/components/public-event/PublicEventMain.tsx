import { useEffect } from "react";
import { Link, useSearchParams } from "react-router";
import publicText from "../../i18n/messages/public";
import { useT } from "../../i18n/useT";
import { vnClock, vnDate, vnDayTime } from "../../registration/format";
import type { Route } from "../../routes/+types/event-detail";
import { StatusBadge } from "../sharedcomponents/ManagementUI";
import RefreshButton from "../sharedcomponents/RefreshButton";
import SessionCard from "./SessionCard";

export default function PublicEventMain({ loaderData }: Pick<Route.ComponentProps, "loaderData">) {
  const t = useT(publicText);
  const { detail, role } = loaderData;
  const { event, contact, sessions } = detail;
  const [search] = useSearchParams();
  const list = search.get("list");
  const back = "/events" + (list ? "?" + new URLSearchParams(list) : "");
  // `?session=` comes back from the login redirect: bring the chosen session into view.
  const target = Number(search.get("session")) || undefined;
  useEffect(() => {
    const card = target ? document.getElementById(`session-${target}`) : null;
    card?.scrollIntoView({ block: "center" });
    card?.querySelector<HTMLElement>("button:not(:disabled), [data-focus]")?.focus();
  }, [target]);
  const when = (utc: string) => `${vnClock(utc)} ${vnDate(utc)}`;
  return (
    <>
      <p className="mg-breadcrumb">
        <Link className="mg-link" to={back}>
          {t.backToEvents}
        </Link>
      </p>
      <header className="mg-heading">
        <div>
          <h1>{event.name}</h1>
          <p className="pb-meta">
            {[
              event.categoryName,
              event.organiserName,
              vnDate(event.startAt),
              `${t.registrationDeadline} ${vnDayTime(event.registrationDeadline)}`,
            ].join(" · ")}
          </p>
        </div>
        {event.status !== "Published" && <StatusBadge status={event.status} />}
      </header>
      <section className="mg-card pb-event-info" aria-label={t.eventInfo}>
        <dl className="mg-details">
          <div>
            <dt>{t.timeVn}</dt>
            <dd>
              {when(event.startAt)} – {when(event.endAt)}
            </dd>
          </div>
          <div>
            <dt>{t.organiserUnit}</dt>
            <dd>{event.organiserName}</dd>
          </div>
          <div>
            <dt>{t.contact}</dt>
            <dd>
              {contact.fullName}
              {contact.phone && <> · {contact.phone}</>}
              <br />
              <a className="mg-link" href={`mailto:${contact.email}`}>
                {contact.email}
              </a>
            </dd>
          </div>
        </dl>
        {event.description && <p className="mg-description">{event.description}</p>}
      </section>
      <div className="pb-section-head">
        <h2>{t.sessionsHeading}</h2>
        <RefreshButton />
      </div>
      {sessions.length ? (
        <ul className="pb-sessions pb-list">
          {sessions.map((session) => (
            <SessionCard
              key={session.id}
              eventId={event.id}
              session={session}
              role={role}
              highlighted={session.id === target}
            />
          ))}
        </ul>
      ) : (
        <p className="pb-state">{t.noSessions}</p>
      )}
    </>
  );
}
