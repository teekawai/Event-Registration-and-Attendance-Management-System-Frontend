import { useEffect, useRef } from "react";
import { Form, Link, useActionData, useNavigation, useSearchParams } from "react-router";
import { PageHeading, StatusBadge, type ActionFeedback } from "../sharedcomponents/ManagementUI";
import EventFields from "./EventFields";
import type { Route } from "../../routes/+types/management-event-new";

export default function EventNewMain({ loaderData }: Pick<Route.ComponentProps, "loaderData">) {
  const result = useActionData<ActionFeedback>();
  const busy = useNavigation().state !== "idle";
  const [params] = useSearchParams();
  const form = useRef<HTMLFormElement>(null);
  const list = params.get("list");
  const back = "/admin/events" + (list ? "?" + new URLSearchParams(list) : "");
  useEffect(() => { if (result) form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(); }, [result]);
  return <>
    <PageHeading title="Tạo sự kiện" />
    <p className="mg-breadcrumb"><Link to={back}>Sự kiện</Link> / Tạo sự kiện</p>
    <Form method="post" className="mg-event-form" ref={form} noValidate>
      <section className="mg-card mg-form-stack">
        <h2>Thông tin sự kiện</h2>
        <EventFields {...loaderData} admin fields={result?.fields ?? {}} />
        {result?.message && <p className="mg-error" role="alert">{result.message}</p>}
      </section>
      <aside className="mg-card mg-form-stack">
        <h2>Trạng thái khi tạo</h2><div><StatusBadge status="Draft" /></div>
        <div className="mg-row-actions">
          <button type="submit" className="mg-btn mg-primary" disabled={busy}>{busy ? "Đang lưu…" : "Tạo sự kiện"}</button>
          <Link className="mg-btn" to={back}>Hủy</Link>
        </div>
      </aside>
    </Form>
  </>;
}
