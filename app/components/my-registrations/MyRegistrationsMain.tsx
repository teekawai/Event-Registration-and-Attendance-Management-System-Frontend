import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import common from "../../i18n/messages/common";
import publicText from "../../i18n/messages/public";
import { useLang, useT } from "../../i18n/useT";
import { registrationStatusLabels, type MyRegistration } from "../../registration/contracts";
import { vnDate, vnTimeRange } from "../../registration/format";
import type { Route } from "../../routes/+types/my-registrations";
import { ActionDialog, FilterBar, PageHeading } from "../sharedcomponents/ManagementUI";
import RefreshButton from "../sharedcomponents/RefreshButton";
import RegistrationBadge from "../sharedcomponents/RegistrationBadge";
import RegistrationDrawer from "../sharedcomponents/RegistrationDrawer";
import FeedbackDialog from "../outcomes/FeedbackDialog";

const sorts = ["sessionStartAt", "-sessionStartAt", "-registeredAt", "registeredAt"] as const;

export default function MyRegistrationsMain({
  loaderData,
}: Pick<Route.ComponentProps, "loaderData">) {
  const t = useT(publicText);
  const c = useT(common);
  const statusLabels = registrationStatusLabels[useLang()];
  const { items, events, total, drawer } = loaderData;
  const [params] = useSearchParams();
  // The registration code opens the shared registration details drawer through `?reg=`.
  const withReg = (id: number | null) => {
    const next = new URLSearchParams(params);
    if (id === null) next.delete("reg");
    else next.set("reg", String(id));
    return "?" + next;
  };
  const [cancelling, setCancelling] = useState<MyRegistration>();
  const [reviewing, setReviewing] = useState<MyRegistration>();
  const [notice, setNotice] = useState<{ ok: boolean; text: string }>();
  // The cancel button disappears after cancelling; move focus to the outcome instead.
  // This runs after the dialog's own cleanup has returned focus to the trigger.
  const noticeRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (notice) noticeRef.current?.focus();
  }, [notice]);
  return (
    <>
      <PageHeading
        title={c.myRegistrations}
        description={t.myRegistrationsIntro}
        action={<RefreshButton />}
      />
      <div aria-live="polite" ref={noticeRef} tabIndex={-1} className="pb-notice">
        {notice && <p className={notice.ok ? "mg-success" : "mg-error"}>{notice.text}</p>}
      </div>
      {total > 0 && (
        <FilterBar hasSort submitButton={false}>
          <select name="status" defaultValue={params.get("status") ?? ""} aria-label={t.status}>
            <option value="">{t.allStatuses}</option>
            {Object.entries(statusLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <select name="eventId" defaultValue={params.get("eventId") ?? ""} aria-label={t.event}>
            <option value="">{t.allEvents}</option>
            {events.map((event) => (
              <option key={event.id} value={event.id}>
                {event.name}
              </option>
            ))}
          </select>
          <select
            name="sort"
            defaultValue={params.get("sort") ?? "sessionStartAt"}
            aria-label={t.sort}
          >
            {sorts.map((value) => (
              <option key={value} value={value}>
                {t.mySorts[value]}
              </option>
            ))}
          </select>
        </FilterBar>
      )}
      {items.length ? (
        <ul className="pb-registrations pb-list">
          {items.map((item) => (
            <li key={item.id} className="pb-registration">
              <div>
                <h2>{item.sessionTitle}</h2>
                <p className="pb-muted">
                  {item.eventName} · {vnDate(item.sessionStartAt)}
                </p>
                <p className="pb-muted">
                  {item.venueName} · {vnTimeRange(item.sessionStartAt, item.sessionEndAt)}
                </p>
              </div>
              <div>
                <RegistrationBadge status={item.status} position={item.waitlistPosition} />
              </div>
              <div className="pb-code">
                <span>{t.registrationCode}</span>
                <strong>
                  <Link
                    className="pb-code-link"
                    to={withReg(item.id)}
                    preventScrollReset
                    data-reg={item.id}
                    title={t.viewDetails}
                  >
                    {item.code}
                  </Link>
                </strong>
              </div>
              <div className="pb-registration-action">
                {item.canFeedback && <button type="button" className="mg-btn mg-primary" onClick={() => setReviewing(item)}>{t.review}</button>}
                {item.canCancel && (
                  <button type="button" className="mg-btn" onClick={() => setCancelling(item)}>
                    {t.cancelRegistration}
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      ) : total ? (
        <section className="pb-state pb-list" role="status">
          <h2>{t.noMatch}</h2>
          <Link className="mg-btn" to="?">
            {c.clearFilters}
          </Link>
        </section>
      ) : (
        <section className="pb-state" role="status">
          <h2>{t.noneYet}</h2>
          <Link className="mg-btn mg-primary" to="/events">
            {t.exploreEvents}
          </Link>
        </section>
      )}
      {drawer && <RegistrationDrawer data={drawer} closeHref={withReg(null)} />}
      {reviewing && <FeedbackDialog key={reviewing.id} item={reviewing}
        canFeedback={items.some(item => item.id === reviewing.id && item.canFeedback)}
        close={() => setReviewing(undefined)}
        onOutcome={(ok, text) => setNotice({ ok, text })} />}
      {cancelling && (
        <ActionDialog
          title={t.cancelTitle(cancelling.sessionTitle)}
          intent="cancel"
          submit={t.confirmCancel}
          dismiss={t.keepRegistration}
          destructive
          close={() => setCancelling(undefined)}
          onSuccess={(text) => setNotice({ ok: true, text: text ?? t.cancelledNotice })}
          // 403/422 make this cancellation obsolete: close it and explain on the page.
          onFailure={(feedback) => {
            if (feedback.status !== 403 && feedback.status !== 422) return false;
            setNotice({ ok: false, text: feedback.message ?? t.cannotCancel });
            return true;
          }}
        >
          {() => (
            <>
              <input type="hidden" name="id" value={cancelling.id} />
              <p>
                {cancelling.eventName} · {vnDate(cancelling.sessionStartAt)} ·{" "}
                {vnTimeRange(cancelling.sessionStartAt, cancelling.sessionEndAt)}
              </p>
              <p>
                {cancelling.status === "Confirmed"
                  ? t.losesSeat
                  : t.leavesWaitlist}
              </p>
            </>
          )}
        </ActionDialog>
      )}
    </>
  );
}
