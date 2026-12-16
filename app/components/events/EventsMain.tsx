import { Link, useSearchParams } from "react-router";
import common from "../../i18n/messages/common";
import management from "../../i18n/messages/management";
import publicText from "../../i18n/messages/public";
import { useLang, useT } from "../../i18n/useT";
import { displayDate, statusLabels } from "../../management/contracts";
import { FilterBar, PageHeading, Pagination, SortLink, StatusBadge, Table } from "../sharedcomponents/ManagementUI";
import type { Route } from "../../routes/+types/management-events";

export default function EventsMain({ loaderData }: Pick<Route.ComponentProps, "loaderData">) {
  const { page, categories, organisers, admin } = loaderData;
  const [params] = useSearchParams();
  const lang = useLang();
  const t = useT(management);
  const c = useT(common);
  const p = useT(publicText);
  const back = params.size ? "?list=" + encodeURIComponent(params.toString()) : "";
  return <>
    <PageHeading title={admin ? t.eventsHeading : c.myEvents} description={admin ? t.eventsIntro : undefined}
      action={admin && <Link className="mg-btn mg-primary" to={"new" + back}>{t.createEventButton}</Link>} />
    <FilterBar hasSort>
      <input name="q" defaultValue={params.get("q") ?? ""} aria-label={p.eventNameLabel} placeholder={p.searchPlaceholder} />
      {admin && <select name="organiserId" defaultValue={params.get("organiserId") ?? ""} aria-label={t.organiser}>
        <option value="">{t.organiser}</option>{organisers.map(user => <option key={user.id} value={user.id}>{user.organization || user.fullName}</option>)}
      </select>}
      <select name="categoryId" defaultValue={params.get("categoryId") ?? ""} aria-label={p.eventCategory}>
        <option value="">{p.eventCategory}</option>{categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
      </select>
      <select name="status" defaultValue={params.get("status") ?? ""} aria-label={p.status}>
        <option value="">{p.status}</option>{Object.entries(statusLabels[lang]).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      </select>
      <input type="date" name="from" title={t.fromDateVn} aria-label={t.fromDateVn} defaultValue={params.get("from") ?? ""} />
      <input type="date" name="to" title={t.toDateVn} aria-label={t.toDateVn} defaultValue={params.get("to") ?? ""} />
      <select name="sort" defaultValue={params.get("sort") ?? "startAt"} aria-label={p.sort}>
        {Object.entries(t.eventSorts).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      </select>
    </FilterBar>
    <Table headers={[<SortLink field="name" defaultSort="startAt">{p.eventNameLabel}</SortLink>, t.category, t.organiser,
      <SortLink field="startAt" defaultSort="startAt">{t.startVn}</SortLink>, p.status]}
      empty={params.size ? t.noMatchingEvents : t.noEvents}>
      {page.items.length ? page.items.map(event => <tr key={event.id}>
        <td><Link className="mg-link" to={event.id + back}>{event.name}</Link></td><td>{event.categoryName}</td>
        <td>{event.organiserName}</td><td>{displayDate(event.startAt)}</td><td><StatusBadge status={event.status} /></td>
      </tr>) : null}
    </Table>
    <Pagination page={page} noun={p.eventsNoun} />
  </>;
}
