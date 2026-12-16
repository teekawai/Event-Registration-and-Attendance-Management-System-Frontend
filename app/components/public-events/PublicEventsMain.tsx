import { Link, useSearchParams } from "react-router";
import common from "../../i18n/messages/common";
import publicText from "../../i18n/messages/public";
import { useT } from "../../i18n/useT";
import { vnDateRange } from "../../registration/format";
import type { Route } from "../../routes/+types/events";
import { FilterBar, PageHeading, Pagination, StatusBadge } from "../sharedcomponents/ManagementUI";

const sorts = ["startAt", "-startAt", "name", "-name", "-createdAt"] as const;

export default function PublicEventsMain({ loaderData }: Pick<Route.ComponentProps, "loaderData">) {
  const t = useT(publicText);
  const c = useT(common);
  const { page, categories } = loaderData;
  const [params] = useSearchParams();
  // Carry the current filters so "back to list" restores them.
  const list = params.size ? "?list=" + encodeURIComponent(params.toString()) : "";
  return (
    <>
      <PageHeading title={t.exploreEvents} description={t.exploreIntro} />
      <div className="pb-filters">
        <FilterBar hasSort submitButton={false}>
          <input
            name="q"
            defaultValue={params.get("q") ?? ""}
            aria-label={t.eventNameLabel}
            placeholder={t.searchPlaceholder}
          />
          <select
            name="categoryId"
            defaultValue={params.get("categoryId") ?? ""}
            aria-label={t.eventCategory}
          >
            <option value="">{t.eventCategory}</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
          <fieldset className="pb-range">
            <legend>{t.dateRange}</legend>
            <label>
              {t.from}
              <input type="date" name="from" defaultValue={params.get("from") ?? ""} />
            </label>
            <label>
              {t.to}
              <input type="date" name="to" defaultValue={params.get("to") ?? ""} />
            </label>
          </fieldset>
          <select name="sort" defaultValue={params.get("sort") ?? "startAt"} aria-label={t.sort}>
            {sorts.map((value) => (
              <option key={value} value={value}>
                {t.publicSorts[value]}
              </option>
            ))}
          </select>
        </FilterBar>
      </div>
      {page.items.length ? (
        <ul className="pb-grid pb-list">
          {page.items.map((event) => (
            <li key={event.id} className="pb-card">
              <div className="pb-card-tags">
                <span className="pb-pill">{event.categoryName}</span>
                {/* Closed or completed events stay readable: say why registering is not possible. */}
                {event.status !== "Published" && <StatusBadge status={event.status} />}
              </div>
              <h2>
                <Link className="pb-card-link" to={`/events/${event.id}${list}`}>
                  {event.name}
                </Link>
              </h2>
              <p className="pb-muted">{event.organiserName}</p>
              <div className="pb-card-foot">
                <span>{vnDateRange(event.startAt, event.endAt)}</span>
                <strong className="pb-seats">
                  {event.seatsLeft ? t.seatsLeft(event.seatsLeft) : t.full}
                </strong>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <section className="pb-state pb-list" role="status">
          <h2>{t.noEventsTitle}</h2>
          <p>{t.noEventsHint}</p>
          {params.size > 0 && (
            <Link className="mg-btn" to="?">
              {c.clearFilters}
            </Link>
          )}
        </section>
      )}
      <Pagination page={page} noun={t.eventsNoun} />
    </>
  );
}
