import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Link, useFetcher, useRevalidator, useSearchParams } from "react-router";
import {
  checkInLead,
  validKeyword,
  type AttendanceRole,
  type AttendanceSession,
  type AttendanceSummary,
  type CheckInResult,
} from "../../attendance/contracts";
import attendance from "../../i18n/messages/attendance";
import common from "../../i18n/messages/common";
import publicText from "../../i18n/messages/public";
import { useLang } from "../../i18n/useT";
import { displayDate, type Page } from "../../management/contracts";
import { registrationStatusLabels, type SessionRegistration } from "../../registration/contracts";
import { FilterBar, Pagination, SortLink } from "../sharedcomponents/ManagementUI";
import AttendanceTotals from "./AttendanceTotals";

type Region<T> = { value: T | null; failed: boolean };
type Feedback = {
  ok?: boolean;
  intent?: string;
  result?: CheckInResult;
  fields?: Record<string, string>;
  message?: string;
  uncertain?: boolean;
  status?: number;
};
type Modal = "finalize" | SessionRegistration;

export default function AttendanceDetailMain({
  role,
  home,
  session,
  summary,
  people,
  now,
}: {
  role: AttendanceRole;
  home: string;
  session: AttendanceSession;
  summary: Region<AttendanceSummary>;
  people: Region<Page<SessionRegistration>>;
  now: number;
}) {
  const staff = role === "Staff";
  const lang = useLang();
  const t = attendance[lang];
  const c = common[lang];
  const fetcher = useFetcher<Feedback>();
  const recovery = useFetcher<{
    session: AttendanceSession;
    people: Region<Page<SessionRegistration>>;
    summary: Region<AttendanceSummary>;
  }>();
  const { state: readState, revalidate } = useRevalidator();
  const [search] = useSearchParams();
  const [modal, setModal] = useState<Modal | null>(null);
  const [keywordErrorText, setKeywordErrorText] = useState("");
  const [sample, setSample] = useState(now);
  const [previewBusy, setPreviewBusy] = useState(false);
  const lastKeyword = useRef("");
  const checkInInput = useRef<HTMLInputElement>(null);
  const reasonInput = useRef<HTMLTextAreaElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const handled = useRef<Feedback | undefined>(undefined);
  const modalTitleId = useId();

  useEffect(() => {
    const baseline = performance.now();
    const timer = window.setInterval(() => setSample(now + performance.now() - baseline), 1000);
    return () => window.clearInterval(timer);
  }, [now]);

  useEffect(() => {
    if (!modal) return;
    const element = dialog.current;
    if (element && !element.open) element.showModal();
    cancel.current?.focus();
  }, [modal]);

  useEffect(() => {
    if (staff) return;
    const refresh = () => {
      if (document.visibilityState === "visible") void revalidate();
    };
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [staff, revalidate]);

  useEffect(() => {
    if (fetcher.state !== "idle" || !fetcher.data || handled.current === fetcher.data) return;
    handled.current = fetcher.data;
    if (fetcher.data.ok) {
      dialog.current?.close();
      if (fetcher.data.intent === "check-in") {
        const input = checkInInput.current;
        if (input) {
          input.value = "";
          input.focus();
        }
      }
    } else if (fetcher.data.fields?.note) {
      reasonInput.current?.focus();
    } else if (fetcher.data.fields?.keyword) {
      checkInInput.current?.focus();
    }
    if (fetcher.data.status === 422) void revalidate();
  }, [fetcher.data, fetcher.state, revalidate]);

  const estimatedNow = Math.max(now, sample);
  const opens = Date.parse(session.startAt) - checkInLead;
  const ends = Date.parse(session.endAt);
  const inactive = session.eventStatus === "Cancelled";
  const canCheckIn =
    estimatedNow >= opens &&
    estimatedNow <= ends &&
    !inactive &&
    session.eventStatus !== "Completed";
  const canFinalize = estimatedNow > ends && !inactive;
  const canCorrect = !inactive && session.eventStatus !== "Completed";
  const busy = fetcher.state !== "idle";
  const feedback = fetcher.data;
  function openModal(value: Modal) {
    fetcher.reset();
    recovery.reset();
    setModal(value);
    if (value === "finalize") {
      setPreviewBusy(true);
      void revalidate().finally(() => setPreviewBusy(false));
    }
  }

  function recover() {
    if (!feedback?.uncertain) {
      void revalidate();
      return;
    }
    const query = new URLSearchParams();
    if (lastKeyword.current) query.set("q", lastKeyword.current);
    void recovery.load(home + "/" + session.id + "?" + query);
    void revalidate();
  }

  const recoveryBusy = recovery.state !== "idle" || readState !== "idle";
  const recoveryReady =
    recovery.data?.session.id === session.id &&
    !recovery.data.summary.failed &&
    !recovery.data.people.failed &&
    !recoveryBusy;
  const mutationsBlocked = busy || readState !== "idle" || (feedback?.uncertain && !recoveryReady);

  function submitCheckIn(event: FormEvent<HTMLFormElement>) {
    recovery.reset();
    const keyword = String(new FormData(event.currentTarget).get("keyword") ?? "").trim();
    if (!validKeyword(keyword)) {
      event.preventDefault();
      setKeywordErrorText(t.keywordError);
      checkInInput.current?.focus();
      return;
    }
    lastKeyword.current = keyword;
    setKeywordErrorText("");
  }

  const resultText = feedback?.result
    ? feedback.result.alreadyAttended
      ? t.alreadyCheckedIn(displayDate(feedback.result.checkInAt), feedback.result.fullName)
      : t.checkedIn(feedback.result.fullName, displayDate(feedback.result.checkInAt))
    : feedback?.message;
  const currentKeywordError = keywordErrorText || (!modal && feedback?.fields?.keyword);
  const labels = registrationStatusLabels[lang];
  const statuses = Object.entries(labels).filter(
    ([status]) => !staff || ["Confirmed", "Attended", "Absent"].includes(status),
  );
  const attendanceLabel = (status: SessionRegistration["status"]) =>
    status === "Confirmed" ? t.notCheckedIn : labels[status];

  return (
    <div className="at-detail">
      <p className="mg-breadcrumb">
        <Link className="mg-link" to={home}>
          ← {staff ? t.staffHeading : t.speakerHeading}
        </Link>
      </p>
      <header className="mg-heading">
        <div>
          <h1>{session.title}</h1>
          <p>{session.eventName}</p>
          <p>
            {displayDate(session.startAt)} – {displayDate(session.endAt)} (VN) · {session.venueName}
          </p>
        </div>
        {!staff && (
          <button
            type="button"
            className="mg-btn"
            disabled={readState !== "idle"}
            onClick={() => void revalidate()}
          >
            {c.refresh}
          </button>
        )}
      </header>

      {summary.value ? (
        <AttendanceTotals summary={summary.value} />
      ) : (
        <section className="mg-card">
          <p role="status">{t.summaryFailed}</p>
          <button type="button" className="mg-link" onClick={() => void revalidate()}>
            {t.retrySummary}
          </button>
        </section>
      )}

      {staff && (
        <section className="mg-card at-check-in" aria-labelledby="at-check-in">
          <h2 id="at-check-in">{t.checkIn}</h2>
          <fetcher.Form method="post" noValidate className="at-entry" onSubmit={submitCheckIn}>
            <input type="hidden" name="intent" value="check-in" />
            <label className="mg-field">
              <span>{t.keywordLabel}</span>
              <input
                ref={checkInInput}
                name="keyword"
                placeholder={t.keywordPlaceholder}
                autoComplete="off"
                aria-invalid={!!currentKeywordError}
                aria-describedby={currentKeywordError ? "at-keyword-error" : "at-window"}
                onChange={() => setKeywordErrorText("")}
              />
              {currentKeywordError && (
                <span id="at-keyword-error" className="mg-field-error">
                  {currentKeywordError}
                </span>
              )}
            </label>
            <button
              type="submit"
              className="mg-btn mg-primary"
              disabled={!canCheckIn || mutationsBlocked}
            >
              {busy && fetcher.formData?.get("intent") === "check-in"
                ? t.recording
                : t.checkIn}
            </button>
          </fetcher.Form>
          <p className="mg-hint" id="at-window">
            {inactive
              ? t.eventCancelled
              : session.eventStatus === "Completed"
                ? t.eventCompleted
                : !canCheckIn && estimatedNow > ends
                  ? t.checkInClosed
                  : t.checkInWindow}{" "}
            {inactive || session.eventStatus === "Completed"
              ? ""
              : `${displayDate(new Date(opens).toISOString())} – ${displayDate(session.endAt)} (VN)`}
          </p>
          <div aria-live="polite" role="status">
            {resultText && (!modal || feedback?.ok || feedback?.uncertain) && (
              <p className={feedback?.ok ? "mg-success" : "mg-error"}>{resultText}</p>
            )}
          </div>
          {feedback?.uncertain && !recoveryReady && !modal && (
            <button className="mg-btn" type="button" disabled={recoveryBusy} onClick={recover}>
              {t.refreshBeforeRetry}
            </button>
          )}
        </section>
      )}

      {!staff && <nav className="mg-tabs" aria-label={t.detailNav}>
        <Link to="?" aria-current="page">{t.attendeesTab}</Link><Link to="?tab=feedback">{t.feedbackTab}</Link>
      </nav>}
      <section aria-labelledby="at-people">
        <div className="mg-section-heading at-people-heading">
          <h2 id="at-people">{staff ? t.registrants : t.attendeesTab}</h2>
          {staff && (
            <div>
              <button
                className="mg-btn"
                type="button"
                disabled={!canFinalize || mutationsBlocked}
                onClick={() => openModal("finalize")}
              >
                {t.finalize}
              </button>
              {!canFinalize && !inactive && (
                <p className="mg-hint">{t.opensAfter(displayDate(session.endAt))}</p>
              )}
            </div>
          )}
        </div>
        <FilterBar>
          <input
            type="search"
            name="q"
            defaultValue={search.get("q") ?? ""}
            aria-label={t.searchLabel}
            placeholder={t.searchPlaceholder}
          />
          <select name="status" aria-label={t.statusLabel} defaultValue={search.get("status") ?? ""}>
            <option value="">{t.allStatuses}</option>
            {statuses.map(([status]) => (
              <option value={status} key={status}>
                {attendanceLabel(status as SessionRegistration["status"])}
              </option>
            ))}
          </select>
        </FilterBar>
        {people.value ? (
          <>
            <div
              className="mg-table at-people"
              role="region"
              aria-label={t.attendeesRegion}
              tabIndex={0}
            >
              <table aria-label={t.attendeesTab}>
                <thead>
                  <tr>
                    <th scope="col">{t.colCode}</th>
                    <th scope="col">
                      <SortLink field="fullName" defaultSort="registeredAt">
                        {t.colName}
                      </SortLink>
                    </th>
                    <th scope="col">{publicText[lang].email}</th>
                    <th scope="col">{t.statusLabel}</th>
                    <th scope="col">
                      <SortLink field="registeredAt" defaultSort="registeredAt">
                        {t.colRegisteredAt}
                      </SortLink>
                    </th>
                    <th scope="col">
                      <SortLink field="checkInAt" defaultSort="registeredAt">
                        {t.colCheckInAt}
                      </SortLink>
                    </th>
                    {staff && <th scope="col">{t.colActions}</th>}
                  </tr>
                </thead>
                <tbody>
                  {people.value.items.length ? (
                    people.value.items.map((person) => (
                      <tr key={person.id}>
                        <td data-label={t.colCode}>
                          <strong>{person.code}</strong>
                        </td>
                        <td data-label={t.colName}>{person.fullName}</td>
                        <td data-label={publicText[lang].email}>{person.email || "—"}</td>
                        <td data-label={t.statusLabel}>
                          <span className={"at-status at-" + person.status}>
                            {attendanceLabel(person.status)}
                          </span>
                        </td>
                        <td data-label={t.colRegisteredAt}>{displayDate(person.registeredAt)}</td>
                        <td data-label={t.colCheckInAt}>
                          {person.checkInAt ? displayDate(person.checkInAt) : "—"}
                        </td>
                        {staff && (
                          <td data-label={t.colActions}>
                            {person.status === "Absent" && canCorrect ? (
                              <button
                                className="mg-link"
                                type="button"
                                disabled={mutationsBlocked}
                                onClick={() => openModal(person)}
                              >
                                {t.correctAbsent}
                              </button>
                            ) : (
                              "—"
                            )}
                          </td>
                        )}
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={staff ? 7 : 6}>{t.noRegistrations}</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <Pagination page={people.value} noun={t.noun} />
          </>
        ) : (
          <section className="mg-card">
            <p role="status">{t.attendeesFailed}</p>
            <button type="button" className="mg-link" onClick={() => void revalidate()}>
              {t.retryList}
            </button>
          </section>
        )}
      </section>

      {staff && (
        <dialog
          ref={dialog}
          className="mg-dialog"
          aria-labelledby={modalTitleId}
          onCancel={(event) => {
            if (busy) event.preventDefault();
          }}
          onClose={() => setModal(null)}
        >
          {modal && (
            <>
              <h2 id={modalTitleId}>
                {modal === "finalize" ? t.finalize : t.correctAbsent}
              </h2>
              <fetcher.Form
                method="post"
                noValidate
                onSubmit={() => {
                  recovery.reset();
                  lastKeyword.current = modal === "finalize" ? "" : modal.code;
                }}
              >
                <input
                  type="hidden"
                  name="intent"
                  value={modal === "finalize" ? "finalize" : "correct"}
                />
                {modal === "finalize" ? (
                  <p>
                    {previewBusy || readState !== "idle"
                      ? t.readingPending
                      : summary.value
                        ? t.willMarkAbsent(summary.value.confirmed, session.title)
                        : t.pendingUnavailable}
                  </p>
                ) : (
                  <>
                    <input type="hidden" name="keyword" value={modal.code} />
                    <p>
                      {modal.fullName} · {modal.code} · {session.title}
                    </p>
                    <label className="mg-field at-reason">
                      <span>{t.reasonLabel}</span>
                      <textarea
                        ref={reasonInput}
                        name="note"
                        required
                        maxLength={500}
                        aria-invalid={!!feedback?.fields?.note}
                        aria-describedby={feedback?.fields?.note ? "at-note-error" : undefined}
                      />
                      {feedback?.fields?.note && (
                        <span className="mg-field-error" id="at-note-error">
                          {feedback.fields.note}
                        </span>
                      )}
                    </label>
                  </>
                )}
                {feedback?.message && !feedback.ok && (
                  <p className="mg-error" role="alert">
                    {feedback.message}
                  </p>
                )}
                {((feedback?.uncertain && !recoveryReady) ||
                  (modal === "finalize" && summary.failed)) && (
                  <button
                    className="mg-btn"
                    type="button"
                    disabled={recoveryBusy}
                    onClick={recover}
                  >
                    {c.refresh}
                  </button>
                )}
                <div className="mg-dialog-actions">
                  <button
                    ref={cancel}
                    type="button"
                    className="mg-btn"
                    onClick={() => dialog.current?.close()}
                    disabled={busy}
                  >
                    {t.back}
                  </button>
                  <button
                    type="submit"
                    className="mg-btn mg-primary"
                    disabled={
                      mutationsBlocked ||
                      (modal === "finalize"
                        ? previewBusy || !summary.value || !canFinalize
                        : !canCorrect)
                    }
                  >
                    {busy
                      ? t.recording
                      : modal === "finalize"
                        ? t.confirmFinalize
                        : t.confirmCorrection}
                  </button>
                </div>
              </fetcher.Form>
            </>
          )}
        </dialog>
      )}
    </div>
  );
}
