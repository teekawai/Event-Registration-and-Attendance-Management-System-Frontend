import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import management from "../../i18n/messages/management";
import publicText from "../../i18n/messages/public";
import { useLang, useT } from "../../i18n/useT";
import { displayDate, localDateTime, statusLabels, type Session, type Status, type User } from "../../management/contracts";
import EventFields from "./EventFields";
import RegistrationsTab from "./RegistrationsTab";
import { EligibilityTab, FeedbackTab, OutcomeError } from "../outcomes/OutcomeTabs";
import ReportDashboard from "../reports/ReportDashboard";
import XmlTab from "../reports/XmlTab";
import { AccountFields, ActionDialog, Field, PageHeading, SelectField, StatusBadge, Table, TextArea } from "../sharedcomponents/ManagementUI";
import type { Route } from "../../routes/+types/management-event-detail";

type Dialog =
  | { kind: "saveEvent" | "deleteEvent" }
  | { kind: "transition"; status: Status }
  | { kind: "saveSession"; session?: Session }
  | { kind: "deleteSession"; session: Session }
  | { kind: "assign"; session?: Session }
  | { kind: "unassign"; user: User; session?: Session };

const tabKeys = ["info", "sessions", "staff", "registrations", "feedback", "certificates", "reports", "xml", "history"];

export default function EventDetailMain({ loaderData }: Pick<Route.ComponentProps, "loaderData">) {
  const { detail, admin, base, categories, organisers, venues, canPublish, canComplete, registrations, feedback: feedbackRegion, feedbackSessionId, eligibility, reports, assignPassword } = loaderData;
  const { event, sessions, staff, history, transitions } = detail;
  const lang = useLang();
  const t = useT(management);
  const p = useT(publicText);
  const [dialog, setDialog] = useState<Dialog>();
  const [message, setMessage] = useState("");
  const [search] = useSearchParams();
  const tab = search.get("tab") ?? "info";
  const filters = search.get("list");
  const back = base + (filters ? "?" + new URLSearchParams(filters) : "");
  const editable = event.status === "Draft" || event.status === "Published";
  const feedback = { close: () => setDialog(undefined), onSuccess: (text?: string) => setMessage(text ?? "") };
  const statusAction = (status: Status) => t.transitionActions[status] ?? statusLabels[lang][status];
  return <>
    <p className="mg-breadcrumb"><Link className="mg-link" to={back}>{p.backToEvents}</Link></p>
    <PageHeading title={event.name} action={editable && <button className="mg-btn mg-primary" type="button" onClick={() => setDialog({ kind: "saveEvent" })}>{t.editEvent}</button>} />
    <div className="mg-detail-actions">
      <StatusBadge status={event.status} />
      {transitions.map(status => <button type="button" key={status}
        className={status === "Cancelled" ? "mg-btn mg-delete-link" : "mg-btn"}
        onClick={() => setDialog({ kind: "transition", status })}
        disabled={(status === "Published" && !canPublish) || (status === "Completed" && !canComplete)}>
        {statusAction(status)}
      </button>)}
      {admin && event.status === "Draft" && <button type="button" className="mg-btn mg-delete-link" onClick={() => setDialog({ kind: "deleteEvent" })}>{t.deleteDraft}</button>}
    </div>
    {transitions.includes("Published") && !canPublish && <p className="mg-hint">
      {sessions.length ? t.updateDeadline : t.addSessionToPublish}
    </p>}
    {transitions.includes("Completed") && !canComplete && <p className="mg-hint">{t.completeAfterEnd}</p>}
    {message && <p className="mg-success" role="status">{message}</p>}
    <nav className="mg-tabs" aria-label={t.eventDetailNav}>
      {tabKeys.map(key => {
        const next = new URLSearchParams(search);
        if (key !== tab && ["feedback", "certificates", "reports", "xml"].some(item => item === key || item === tab)) {
          for (const param of ["q", "eligible", "rating", "sort", "page", "pageSize", "session", "view", "reg", "from", "to", "groupBy", "sessionId", "detailGroup", "detailStatus", "detailPage"]) next.delete(param);
        }
        next.set("tab", key);
        return <Link key={key} to={"?" + next} aria-current={tab === key ? "page" : undefined}>{t.tabs[key]}</Link>;
      })}
    </nav>

    {tab === "sessions" ? <>
      <div className="mg-section-heading"><h2>{t.sessionList}</h2>
        {editable && <button type="button" className="mg-btn mg-primary" onClick={() => setDialog({ kind: "saveSession" })}>{t.addSessionButton}</button>}
      </div>
      <Table headers={[p.session, t.timeVn, t.venue, t.seats, t.speaker, t.actions]} empty={t.noSessionsYet}>
        {sessions.length ? sessions.map(session => <tr key={session.id}>
          <td><strong>{session.title}</strong></td>
          <td>{displayDate(session.startAt)}<br />{displayDate(session.endAt)}</td>
          <td>{session.venueName}</td>
          <td>{session.confirmed + session.attended}/{session.capacity}<br /><span className="mg-hint">{t.waitlistedFree(session.waitlisted, Math.max(0, session.capacity - session.confirmed - session.attended))}</span></td>
          <td>
            {session.speakers.map(user => <div key={user.id} className="mg-row-actions">
              <span>{user.fullName}{user.organization ? " · " + user.organization : ""}</span>
              <button className="mg-delete-link" type="button" onClick={() => setDialog({ kind: "unassign", user, session })} aria-label={t.removeSpeaker(user.fullName)}>{t.detach}</button>
            </div>)}
            <button type="button" className="mg-link" onClick={() => setDialog({ kind: "assign", session })}>{t.assignSpeakerButton}</button>
          </td>
          <td>{editable ? <div className="mg-row-actions">
            <button type="button" className="mg-link" onClick={() => setDialog({ kind: "saveSession", session })}>{t.edit}</button>
            <button type="button" className="mg-delete-link" onClick={() => setDialog({ kind: "deleteSession", session })}>{t.remove}</button>
          </div> : "—"}</td>
        </tr>) : null}
      </Table>
    </> : tab === "staff" ? <>
      <div className="mg-section-heading"><h2>{t.assignedStaff}</h2><button type="button" className="mg-btn mg-primary" onClick={() => setDialog({ kind: "assign" })}>{t.addStaffButton}</button></div>
      <Table headers={[t.fullName, p.email, t.organisation, t.actions]} empty={t.noStaff}>
        {staff.length ? staff.map(user => <tr key={user.id}><td>{user.fullName}</td><td>{user.email}</td><td>{user.organization || "—"}</td><td>
          <button type="button" className="mg-delete-link" onClick={() => setDialog({ kind: "unassign", user })}>{t.detach}</button>
        </td></tr>) : null}
      </Table>
    </> : tab === "registrations" ? <RegistrationsTab sessions={sessions} data={registrations} />
    : tab === "feedback" ? feedbackRegion?.value ? <FeedbackTab result={feedbackRegion.value} sessions={sessions} sessionId={feedbackSessionId} />
      : feedbackRegion?.error ? <OutcomeError message={feedbackRegion.error} /> : <p className="mg-card">{p.noSessions}</p>
    : tab === "certificates" ? eligibility?.value ? <EligibilityTab key={event.id} result={eligibility.value} />
      : <OutcomeError message={eligibility?.error ?? undefined} />
    : tab === "reports" && reports ? <ReportDashboard key={event.id} screen={reports} event={event}
      options={sessions.map(item => ({ id: item.id, label: item.title }))} />
    : tab === "xml" ? <XmlTab key={event.id} event={event} />
    : tab === "history" ? <Table headers={[t.historyTime, t.historyFrom, t.historyTo, t.historyBy, t.historyNote]}>
      {history.map((change, index) => <tr key={index}><td>{displayDate(change.at)}</td><td>{change.from ? <StatusBadge status={change.from} /> : "—"}</td>
        <td><StatusBadge status={change.to} /></td><td>{change.by}</td><td>{change.note || "—"}</td></tr>)}
    </Table> : <section className="mg-card mg-form-stack">
      <h2>{p.eventInfo}</h2>
      <dl className="mg-details">
        <div><dt>{p.eventCategory}</dt><dd>{event.categoryName}</dd></div>
        <div><dt>{t.responsibleOrganiser}</dt><dd>{event.organiserName}</dd></div>
        <div><dt>{t.startVn}</dt><dd>{displayDate(event.startAt)}</dd></div>
        <div><dt>{t.endVnLabel}</dt><dd>{displayDate(event.endAt)}</dd></div>
        <div><dt>{t.deadlineVnLabel}</dt><dd>{displayDate(event.registrationDeadline)}</dd></div>
      </dl>
      <div><h2>{t.description}</h2><p className="mg-description">{event.description || "—"}</p></div>
    </section>}

    {dialog?.kind === "saveEvent" && <ActionDialog {...feedback} title={t.editEventTitle} submit={t.save} intent="saveEvent">
      {fields => <EventFields event={event} categories={categories} organisers={organisers} admin={admin} fields={fields} />}
    </ActionDialog>}
    {dialog?.kind === "deleteEvent" && <ActionDialog {...feedback} title={t.deleteTitle(event.name)} submit={t.deleteDraft} intent="deleteEvent" destructive>
      {() => <p>{t.deleteEventNote}</p>}
    </ActionDialog>}
    {dialog?.kind === "transition" && <ActionDialog {...feedback} title={statusAction(dialog.status)}
      submit={t.transitionActions[dialog.status] ?? t.confirm} intent="transition" destructive={dialog.status === "Cancelled"}>
      {fields => <><input type="hidden" name="status" value={dialog.status} />
        {dialog.status === "Cancelled" ? <>
          <p>{t.cancelEventNote(event.name)}</p>
          <TextArea label={t.cancelReason} name="note" required error={fields.note} />
        </> : <p>{t.transitionNote(event.name)}</p>}
      </>}
    </ActionDialog>}
    {dialog?.kind === "saveSession" && <ActionDialog {...feedback} title={dialog.session ? t.editSessionTitle : t.addSessionTitle} submit={t.save} intent="saveSession">
      {fields => <>
        {dialog.session && <input type="hidden" name="id" value={dialog.session.id} />}
        <Field label={t.sessionTitleField} name="title" defaultValue={dialog.session?.title} required error={fields.title} />
        <SelectField label={t.venue} name="venueId" defaultValue={dialog.session?.venueId ?? ""} required error={fields.venueId}>
          <option value="">{t.chooseVenue}</option>{venues.map(venue => <option key={venue.id} value={venue.id}>{t.venueOption(venue.name, venue.capacity)}</option>)}
        </SelectField>
        <Field label={t.startVn} name="startAt" type="datetime-local" step="1" defaultValue={localDateTime(dialog.session?.startAt ?? event.startAt)} required error={fields.startAt} />
        <Field label={t.endVnLabel} name="endAt" type="datetime-local" step="1" defaultValue={localDateTime(dialog.session?.endAt ?? event.endAt)} required error={fields.endAt} />
        <Field label={t.capacity} name="capacity" type="number" min="1" defaultValue={dialog.session?.capacity} required error={fields.capacity} />
      </>}
    </ActionDialog>}
    {dialog?.kind === "deleteSession" && <ActionDialog {...feedback} title={t.deleteTitle(dialog.session.title)} submit={t.deleteSession} intent="deleteSession" destructive>
      {() => <><input type="hidden" name="id" value={dialog.session.id} /><p>{t.deleteSessionNote}</p></>}
    </ActionDialog>}
    {dialog?.kind === "assign" && <ActionDialog {...feedback} title={dialog.session ? t.assignSpeakerTitle : t.addStaffTitle} submit={t.assign} intent="assign">
      {fields => <>
        {dialog.session && <input type="hidden" name="sessionId" value={dialog.session.id} />}
        <p className="mg-hint">{assignPassword ? t.assignHintPassword : t.assignHintCode}</p>
        <AccountFields fields={fields} password={assignPassword} />
      </>}
    </ActionDialog>}
    {dialog?.kind === "unassign" && <ActionDialog {...feedback} title={t.unassignTitle(dialog.user.fullName)} submit={t.unassign} intent="unassign" destructive>
      {() => <><input type="hidden" name="id" value={dialog.user.id} />
        {dialog.session && <input type="hidden" name="sessionId" value={dialog.session.id} />}
        <p>{dialog.session ? t.unassignFromSession : t.unassignFromEvent}</p>
      </>}
    </ActionDialog>}
  </>;
}
