import { Link, useSearchParams } from "react-router";
import { displayDate, statuses } from "../../management/contracts";
import { FilterBar, PageHeading, Pagination, SortLink, StatusBadge, Table } from "../sharedcomponents/ManagementUI";
import type { Route } from "../../routes/+types/management-events";

export default function EventsMain({ loaderData }: Pick<Route.ComponentProps, "loaderData">) {
  const { page, categories, organisers, admin } = loaderData;
  const [params] = useSearchParams();
  const back = params.size ? "?list=" + encodeURIComponent(params.toString()) : "";
  return <>
    <PageHeading title={admin ? "Sự kiện" : "Sự kiện của tôi"} description={admin ? "Quản lý sự kiện trên toàn hệ thống." : undefined}
      action={admin && <Link className="mg-btn mg-primary" to={"new" + back}>+ Tạo sự kiện</Link>} />
    <FilterBar hasSort>
      <input name="q" defaultValue={params.get("q") ?? ""} aria-label="Tên sự kiện" placeholder="Tìm theo tên sự kiện" />
      {admin && <select name="organiserId" defaultValue={params.get("organiserId") ?? ""} aria-label="Organiser">
        <option value="">Organiser</option>{organisers.map(user => <option key={user.id} value={user.id}>{user.organization || user.fullName}</option>)}
      </select>}
      <select name="categoryId" defaultValue={params.get("categoryId") ?? ""} aria-label="Loại sự kiện">
        <option value="">Loại sự kiện</option>{categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
      </select>
      <select name="status" defaultValue={params.get("status") ?? ""} aria-label="Trạng thái">
        <option value="">Trạng thái</option>{Object.entries(statuses).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      </select>
      <input type="date" name="from" title="Từ ngày (VN)" aria-label="Từ ngày (VN)" defaultValue={params.get("from") ?? ""} />
      <input type="date" name="to" title="Đến ngày (VN)" aria-label="Đến ngày (VN)" defaultValue={params.get("to") ?? ""} />
      <select name="sort" defaultValue={params.get("sort") ?? "startAt"} aria-label="Sắp xếp">
        <option value="startAt">Bắt đầu tăng dần</option><option value="-startAt">Bắt đầu giảm dần</option>
        <option value="-createdAt">Mới tạo</option><option value="createdAt">Tạo sớm nhất</option>
        <option value="name">Tên A–Z</option><option value="-name">Tên Z–A</option>
      </select>
    </FilterBar>
    <Table headers={[<SortLink field="name" defaultSort="startAt">Tên sự kiện</SortLink>, "Loại", "Organiser",
      <SortLink field="startAt" defaultSort="startAt">Bắt đầu (VN)</SortLink>, "Trạng thái"]}
      empty={params.size ? "Không có sự kiện phù hợp." : "Chưa có sự kiện."}>
      {page.items.length ? page.items.map(event => <tr key={event.id}>
        <td><Link className="mg-link" to={event.id + back}>{event.name}</Link></td><td>{event.categoryName}</td>
        <td>{event.organiserName}</td><td>{displayDate(event.startAt)}</td><td><StatusBadge status={event.status} /></td>
      </tr>) : null}
    </Table>
    <Pagination page={page} noun="sự kiện" />
  </>;
}
