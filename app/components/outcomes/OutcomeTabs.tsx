import { useState } from "react";
import { Form, Link, useSearchParams } from "react-router";
import { numberLocale } from "../../i18n/lang";
import common from "../../i18n/messages/common";
import outcomes from "../../i18n/messages/outcomes";
import { useLang } from "../../i18n/useT";
import { displayDate, type Session } from "../../management/contracts";
import type { Eligibility, FeedbackList } from "../../outcomes/contracts";
import { ActionDialog, Pagination } from "../sharedcomponents/ManagementUI";
import "../../assets/outcomes.css";

export function OutcomeError({ message }: { message?: string }) {
  const [query] = useSearchParams();
  const lang = useLang();
  return (
    <div className="mg-card" role="alert">
      <p>{message ?? outcomes[lang].loadFailed}</p>
      <Link to={"?" + query} reloadDocument className="mg-link">
        {common[lang].retry}
      </Link>
    </div>
  );
}

export function FeedbackTab({
  result,
  sessions,
  sessionId,
  anonymous,
}: {
  result: FeedbackList;
  sessions?: Session[];
  sessionId?: number;
  anonymous?: boolean;
}) {
  const [query] = useSearchParams();
  const lang = useLang();
  const t = outcomes[lang];
  const c = common[lang];
  const formatAverage = new Intl.NumberFormat(numberLocale(lang), {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const reset = new URLSearchParams(query);
  for (const key of ["rating", "sort", "page"]) reset.delete(key);
  return (
    <section aria-labelledby="oc-feedback-title">
      <h2 id="oc-feedback-title">{t.feedbackHeading}</h2>
      <div className="mg-card oc-summary">
        {result.averageRating === null ? (
          t.noFeedbackYet
        ) : (
          <>
            <strong>{formatAverage.format(result.averageRating)}/5</strong>
            <span>{t.feedbackCount(result.totalFeedback)}</span>
          </>
        )}
      </div>
      <Form method="get" className="mg-filters" key={query.toString()}>
        <input type="hidden" name="tab" value="feedback" />
        {query.has("list") && <input type="hidden" name="list" value={query.get("list") ?? ""} />}
        {sessions && (
          <select
            name="session"
            aria-label={t.sessionLabel}
            defaultValue={sessionId}
            onChange={(event) => event.currentTarget.form?.requestSubmit()}
          >
            {sessions.map((session) => (
              <option key={session.id} value={session.id}>
                {session.title}
              </option>
            ))}
          </select>
        )}
        <select name="rating" aria-label={t.ratingLabel} defaultValue={query.get("rating") ?? ""}>
          <option value="">{t.allRatings}</option>
          {[1, 2, 3, 4, 5].map((value) => (
            <option key={value} value={value}>
              {t.stars(value)}
            </option>
          ))}
        </select>
        <select
          name="sort"
          aria-label={t.sortLabel}
          defaultValue={query.get("sort") ?? "-createdAt"}
        >
          {Object.entries(t.feedbackSorts).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <button className="mg-btn" type="submit">
          {c.filterSubmit}
        </button>
        {(query.get("rating") || query.get("sort") || query.get("page")) && (
          <Link to={"?" + reset} className="mg-link">
            {c.clearFilters}
          </Link>
        )}
      </Form>
      {result.page.items.length ? (
        <ul className="oc-results">
          {result.page.items.map((item) => (
            <li key={item.id} className="mg-card">
              <div className="oc-line">
                <strong>{anonymous ? t.anonymous : (item.participantName ?? "—")}</strong>
                <span className="oc-rating">★ {item.rating}/5</span>
                <time dateTime={item.createdAt}>{displayDate(item.createdAt)}</time>
              </div>
              <p className="oc-comment">{item.comment || t.ratingOnly}</p>
            </li>
          ))}
        </ul>
      ) : (
        result.totalFeedback > 0 && <p className="mg-card">{t.noMatchingFeedback}</p>
      )}
      {result.page.total > 0 && <Pagination page={result.page} noun={t.feedbackNoun} />}
    </section>
  );
}

export function EligibilityTab({ result }: { result: Eligibility }) {
  const [query] = useSearchParams();
  const lang = useLang();
  const t = outcomes[lang];
  const c = common[lang];
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const reset = new URLSearchParams(query);
  for (const key of ["q", "eligible", "sort", "page"]) reset.delete(key);

  return (
    <section aria-labelledby="oc-eligibility-title">
      <div className="mg-section-heading">
        <h2 id="oc-eligibility-title">{t.certificatesHeading}</h2>
        <button
          type="button"
          className="mg-btn mg-primary"
          disabled={!result.completed}
          onClick={() => setOpen(true)}
        >
          {t.issueAll}
        </button>
      </div>
      {!result.completed && <p className="oc-note">{t.completedOnly}</p>}
      {message && (
        <p className="mg-success" role="status">
          {message}
        </p>
      )}
      <div className="oc-counts">
        <div className="mg-card">
          <span>{t.eligible}</span>
          <strong>{result.eligibleCount}</strong>
        </div>
        <div className="mg-card">
          <span>{t.issued}</span>
          <strong>{result.issuedCount}</strong>
        </div>
      </div>
      <Form method="get" className="mg-filters" key={query.toString()}>
        <input type="hidden" name="tab" value="certificates" />
        {query.has("list") && <input type="hidden" name="list" value={query.get("list") ?? ""} />}
        <input
          name="q"
          type="search"
          aria-label={t.nameOrEmail}
          placeholder={t.searchPlaceholder}
          defaultValue={query.get("q") ?? ""}
        />
        <select
          name="eligible"
          aria-label={t.eligibilityLabel}
          defaultValue={query.get("eligible") ?? ""}
        >
          <option value="">{t.allEligibility}</option>
          <option value="true">{t.eligible}</option>
          <option value="false">{t.notEligible}</option>
        </select>
        <select
          name="sort"
          aria-label={t.sortNameLabel}
          defaultValue={query.get("sort") ?? "fullName"}
        >
          <option value="fullName">{t.nameAscending}</option>
          <option value="-fullName">{t.nameDescending}</option>
        </select>
        <button type="submit" className="mg-btn">
          {c.filterSubmit}
        </button>
        {(query.get("q") || query.get("eligible") || query.get("sort")) && (
          <Link to={"?" + reset} className="mg-link">
            {c.clearFilters}
          </Link>
        )}
      </Form>
      {result.rows.items.length ? (
        <div className="mg-table oc-table">
          <table aria-label={t.eligibilityTable}>
            <thead>
              <tr>
                <th scope="col">{t.colParticipant}</th>
                <th scope="col">{t.colAttended}</th>
                <th scope="col">{t.eligibilityLabel}</th>
                <th scope="col">{t.colIssueStatus}</th>
              </tr>
            </thead>
            <tbody>
              {result.rows.items.map((row) => (
                <tr key={row.participantId}>
                  <td data-label={t.colParticipant}>
                    <div>
                      <strong>{row.fullName}</strong>
                      <br />
                      {row.email}
                    </div>
                  </td>
                  <td data-label={t.colAttended}>
                    {row.totalSessions === null
                      ? row.attended
                      : `${row.attended}/${row.totalSessions}`}
                  </td>
                  <td data-label={t.eligibilityLabel}>
                    {row.eligible ? t.eligible : t.notEligible}
                  </td>
                  <td data-label={t.colIssueStatus}>
                    {row.certificateId === null ? (
                      t.notIssued
                    ) : (
                      <Link className="mg-link" to={"/certificates/" + row.certificateId}>
                        {t.issuedView}
                      </Link>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="mg-card">{t.noParticipants}</p>
      )}
      {result.rows.total > 0 && <Pagination page={result.rows} noun={t.participantsNoun} />}
      {open && (
        <ActionDialog
          title={t.issueTitle}
          intent="issueCertificates"
          submit={t.issueConfirm}
          close={() => setOpen(false)}
          onSuccess={(text) => setMessage(text ?? "")}
        >
          {() => <p>{t.issueBody}</p>}
        </ActionDialog>
      )}
    </section>
  );
}
