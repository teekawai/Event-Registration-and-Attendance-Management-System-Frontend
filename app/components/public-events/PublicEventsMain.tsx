import { Link, useSearchParams } from "react-router";
import { vnDateRange } from "../../registration/format";
import type { Route } from "../../routes/+types/events";
import { FilterBar, PageHeading, Pagination, StatusBadge } from "../sharedcomponents/ManagementUI";

const sorts = [
  ["startAt", "Sắp xếp: Ngày bắt đầu"],
  ["-startAt", "Ngày bắt đầu giảm dần"],
  ["name", "Tên A–Z"],
  ["-name", "Tên Z–A"],
  ["-createdAt", "Mới tạo"],
] as const;

export default function PublicEventsMain({ loaderData }: Pick<Route.ComponentProps, "loaderData">) {
  const { page, categories } = loaderData;
  const [params] = useSearchParams();
  // Carry the current filters so "back to list" restores them.
  const list = params.size ? "?list=" + encodeURIComponent(params.toString()) : "";
  return (
    <>
      <PageHeading
        title="Khám phá sự kiện"
        description="Tìm sự kiện và chọn phiên phù hợp với lịch của bạn."
      />
      <div className="pb-filters">
        <FilterBar hasSort submitButton={false}>
          <input
            name="q"
            defaultValue={params.get("q") ?? ""}
            aria-label="Tên sự kiện"
            placeholder="Tìm theo tên sự kiện"
          />
          <select
            name="categoryId"
            defaultValue={params.get("categoryId") ?? ""}
            aria-label="Loại sự kiện"
          >
            <option value="">Loại sự kiện</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
          <fieldset className="pb-range">
            <legend>Khoảng ngày</legend>
            <label>
              Từ
              <input type="date" name="from" defaultValue={params.get("from") ?? ""} />
            </label>
            <label>
              Đến
              <input type="date" name="to" defaultValue={params.get("to") ?? ""} />
            </label>
          </fieldset>
          <select name="sort" defaultValue={params.get("sort") ?? "startAt"} aria-label="Sắp xếp">
            {sorts.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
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
                  {event.seatsLeft ? `Còn ${event.seatsLeft} chỗ` : "Hết chỗ"}
                </strong>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <section className="pb-state pb-list" role="status">
          <h2>Không tìm thấy sự kiện</h2>
          <p>Thử đổi từ khóa, loại sự kiện hoặc khoảng ngày.</p>
          {params.size > 0 && (
            <Link className="mg-btn" to="?">
              Xóa bộ lọc
            </Link>
          )}
        </section>
      )}
      <Pagination page={page} noun="sự kiện" />
    </>
  );
}
