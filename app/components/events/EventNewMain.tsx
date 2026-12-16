import { useEffect, useRef } from "react";
import { Form, Link, useActionData, useNavigation, useSearchParams } from "react-router";
import common from "../../i18n/messages/common";
import management from "../../i18n/messages/management";
import publicText from "../../i18n/messages/public";
import { useT } from "../../i18n/useT";
import { PageHeading, StatusBadge, type ActionFeedback } from "../sharedcomponents/ManagementUI";
import EventFields from "./EventFields";
import type { Route } from "../../routes/+types/management-event-new";

export default function EventNewMain({ loaderData }: Pick<Route.ComponentProps, "loaderData">) {
  const result = useActionData<ActionFeedback>();
  const busy = useNavigation().state !== "idle";
  const [params] = useSearchParams();
  const t = useT(management);
  const c = useT(common);
  const p = useT(publicText);
  const form = useRef<HTMLFormElement>(null);
  const list = params.get("list");
  const back = "/admin/events" + (list ? "?" + new URLSearchParams(list) : "");
  useEffect(() => { if (result) form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(); }, [result]);
  return <>
    <PageHeading title={t.createEvent} />
    <p className="mg-breadcrumb"><Link to={back}>{t.eventsHeading}</Link> / {t.createEvent}</p>
    <Form method="post" className="mg-event-form" ref={form} noValidate>
      <section className="mg-card mg-form-stack">
        <h2>{p.eventInfo}</h2>
        <EventFields {...loaderData} admin fields={result?.fields ?? {}} />
        {result?.message && <p className="mg-error" role="alert">{result.message}</p>}
      </section>
      <aside className="mg-card mg-form-stack">
        <h2>{t.newEventStatus}</h2><div><StatusBadge status="Draft" /></div>
        <div className="mg-row-actions">
          <button type="submit" className="mg-btn mg-primary" disabled={busy}>{busy ? c.saving : t.createEvent}</button>
          <Link className="mg-btn" to={back}>{c.cancel}</Link>
        </div>
      </aside>
    </Form>
  </>;
}
