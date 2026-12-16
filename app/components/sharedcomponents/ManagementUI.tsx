import { useEffect, useId, useRef, type ComponentProps, type ReactNode } from "react";
import { Form, Link, useFetcher, useNavigation, useRevalidator, useSearchParams, useSubmit } from "react-router";
import common from "../../i18n/messages/common";
import management from "../../i18n/messages/management";
import publicText from "../../i18n/messages/public";
import { useLang, useT } from "../../i18n/useT";
import { statusLabels, type Page, type Status } from "../../management/contracts";

export function PageHeading({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return <header className="mg-heading"><div><h1>{title}</h1>{description && <p>{description}</p>}</div>{action}</header>;
}

export function StatusBadge({ status }: { status: Status }) {
  const lang = useLang();
  return <span className={"mg-badge mg-" + status}>{statusLabels[lang][status]}</span>;
}

export function Table({ headers, children, empty }: { headers: ReactNode[]; children?: ReactNode; empty?: ReactNode }) {
  const t = useT(common);
  return (
    <div className="mg-table" role="region" aria-label={t.tableRegion} tabIndex={0}>
      <table><thead><tr>{headers.map((cell, index) => <th scope="col" key={index}>{cell}</th>)}</tr></thead>
        <tbody>{children || <tr><td colSpan={headers.length}>{empty ?? t.noData}</td></tr>}</tbody>
      </table>
    </div>
  );
}

// `submitButton={false}` matches the Phase 3 mockups: no "Lọc" button, Enter in a text field
// submits (several date inputs would otherwise block implicit submission), selects/dates auto-submit.
export function FilterBar({ children, hasSort = false, submitButton = true }: { children: ReactNode; hasSort?: boolean; submitButton?: boolean }) {
  const [params] = useSearchParams();
  const submit = useSubmit();
  const { state } = useNavigation();
  const t = useT(common);
  return (
    <Form className="mg-filters" method="get" key={params.toString()} aria-label={t.filters}
      onChange={event => {
        if (event.target instanceof HTMLSelectElement || (event.target instanceof HTMLInputElement && event.target.type === "date")) {
          submit(event.currentTarget, { replace: true });
        }
      }}
      onKeyDown={submitButton ? undefined : event => {
        if (event.key === "Enter" && event.target instanceof HTMLInputElement) {
          event.preventDefault();
          submit(event.currentTarget, { replace: true });
        }
      }}>
      {!hasSort && params.has("sort") && <input type="hidden" name="sort" value={params.get("sort") ?? ""} />}
      {params.has("pageSize") && <input type="hidden" name="pageSize" value={params.get("pageSize") ?? ""} />}
      {children}
      {submitButton && <button className="mg-btn" type="submit" disabled={state !== "idle"}>{t.filterSubmit}</button>}
      {Array.from(params.keys()).some(key => !["sort", "page", "pageSize", "reg"].includes(key)) && <Link className="mg-link" to="?">{t.clearFilters}</Link>}
    </Form>
  );
}

export function SortLink({ field, children, defaultSort }: { field: string; children: ReactNode; defaultSort: string }) {
  const [params] = useSearchParams();
  const t = useT(common);
  const current = params.get("sort") ?? defaultSort;
  const next = new URLSearchParams(params);
  next.delete("page");
  next.set("sort", current === field ? "-" + field : field);
  return <Link to={"?" + next} className="mg-sort" aria-label={String(children) + (current === field ? ", " + t.sortAscending : current === "-" + field ? ", " + t.sortDescending : ", " + t.sortBy)}>
    {children}{current === field ? " ↑" : current === "-" + field ? " ↓" : ""}
  </Link>;
}

export function Pagination({ page, noun }: { page: Page<unknown>; noun: string }) {
  const [params] = useSearchParams();
  const t = useT(common);
  const last = Math.max(1, Math.ceil(page.total / page.pageSize));
  const firstRow = page.total ? (page.page - 1) * page.pageSize + 1 : 0;
  const lastRow = Math.min(page.total, page.page * page.pageSize);
  const indexes = Array.from({ length: last }, (_, index) => index + 1)
    .filter(index => index === 1 || index === last || Math.abs(index - page.page) <= 1);
  return <footer className="mg-pages">
    <span>{t.pageRange(firstRow, lastRow, page.total, noun)}</span>
    <nav aria-label={t.pagination}>
      {indexes.map(index => {
        const query = new URLSearchParams(params);
        query.set("page", String(index));
        return <Link key={index} to={"?" + query} aria-label={t.pageN(index)} aria-current={index === page.page ? "page" : undefined}>{index}</Link>;
      })}
    </nav>
  </footer>;
}

type FieldProps = ComponentProps<"input"> & { label: string; error?: string };
export function Field({ label, error, ...input }: FieldProps) {
  const id = useId();
  return <label className="mg-field" htmlFor={id}>
    <span>{label}{input.required ? " *" : ""}</span>
    <input {...input} id={id} aria-invalid={!!error} aria-describedby={error ? id + "-error" : undefined} />
    {error && <span className="mg-field-error" id={id + "-error"}>{error}</span>}
  </label>;
}

export function SelectField({ label, error, children, ...props }: ComponentProps<"select"> & { label: string; error?: string }) {
  const id = useId();
  return <label className="mg-field" htmlFor={id}><span>{label}{props.required ? " *" : ""}</span>
    <select {...props} id={id} aria-invalid={!!error} aria-describedby={error ? id + "-error" : undefined}>{children}</select>
    {error && <span className="mg-field-error" id={id + "-error"}>{error}</span>}
  </label>;
}

export function TextArea({ label, error, ...props }: ComponentProps<"textarea"> & { label: string; error?: string }) {
  const id = useId();
  return <label className="mg-field" htmlFor={id}><span>{label}{props.required ? " *" : ""}</span>
    <textarea {...props} id={id} aria-invalid={!!error} aria-describedby={error ? id + "-error" : undefined} />
    {error && <span className="mg-field-error" id={id + "-error"}>{error}</span>}
  </label>;
}

export type ActionFeedback = { ok?: boolean; message?: string; fields?: Record<string, string>; status?: number; code?: string };

// `dismiss` overrides the close button label; `onFailure` lets a page close the dialog on errors
// that make the action obsolete (the dialog revalidates on 404/422 either way).
export function ActionDialog({ title, submit, intent, children, close, destructive, onSuccess, dismiss, onFailure }: {
  title: string; submit: string; intent: string; close: () => void; destructive?: boolean;
  children: (fields: Record<string, string>) => ReactNode; onSuccess?: (message?: string) => void;
  dismiss?: string; onFailure?: (feedback: ActionFeedback) => boolean | void;
}) {
  const fetcher = useFetcher<ActionFeedback>();
  const { revalidate } = useRevalidator();
  const dialog = useRef<HTMLDialogElement>(null);
  const lastFeedback = useRef<ActionFeedback | undefined>(undefined);
  const titleId = useId();
  const t = useT(common);
  const busy = fetcher.state !== "idle";
  useEffect(() => {
    const element = dialog.current;
    const trigger = document.activeElement;
    element?.showModal();
    return () => {
      element?.close();
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus();
    };
  }, []);
  useEffect(() => {
    if (busy || !fetcher.data || lastFeedback.current === fetcher.data) return;
    lastFeedback.current = fetcher.data;
    if (fetcher.data.ok) {
      onSuccess?.(fetcher.data.message);
      close();
    } else {
      if (fetcher.data.status === 422 || fetcher.data.status === 404) void revalidate();
      if (onFailure?.(fetcher.data)) close();
      else dialog.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
    }
  }, [busy, close, fetcher.data, onSuccess, onFailure, revalidate]);

  return <dialog ref={dialog} className="mg-dialog" aria-labelledby={titleId} onCancel={event => { event.preventDefault(); if (!busy) close(); }}>
    <h2 id={titleId}>{title}</h2>
    <fetcher.Form method="post" noValidate>
      <input type="hidden" name="intent" value={intent} />
      <div className="mg-form-stack">{children(fetcher.data?.fields ?? {})}</div>
      {fetcher.data?.message && !fetcher.data.ok && <p className="mg-error" role="alert">{fetcher.data.message}</p>}
      <div className="mg-dialog-actions">
        <button type="button" className="mg-btn" onClick={close} disabled={busy}>{dismiss ?? (destructive ? t.keep : t.cancel)}</button>
        <button className={"mg-btn " + (destructive ? "mg-danger" : "mg-primary")} type="submit" disabled={busy}>{busy ? t.saving : submit}</button>
      </div>
    </fetcher.Form>
  </dialog>;
}

export function AccountFields({ fields, organiser, password = true }: { fields: Record<string, string>; organiser?: boolean; password?: boolean }) {
  const t = useT(management);
  const p = useT(publicText);
  return <>
    <Field label={organiser ? t.organiserFullName : t.newFullName} name="fullName" required={organiser} error={fields.fullName} />
    <Field label={p.email} name="email" type="email" autoComplete="off" required error={fields.email} />
    {password && <Field label={organiser ? t.password : t.newPassword} name="password" type="password" autoComplete="new-password" required={organiser} error={fields.password} />}
    <div className="mg-fields"><Field label={t.organisationName} name="organization" required={organiser} error={fields.organization} />
      <Field label={p.phone} name="phone" type="tel" error={fields.phone} /></div>
  </>;
}
