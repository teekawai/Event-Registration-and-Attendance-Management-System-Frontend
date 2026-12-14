import { useState } from "react";
import { useSearchParams } from "react-router";
import { roleHome } from "../../auth/auth";
import { displayDate } from "../../management/contracts";
import { AccountFields, ActionDialog, FilterBar, PageHeading, Pagination, SortLink, Table } from "../sharedcomponents/ManagementUI";
import type { Route } from "../../routes/+types/management-users";

export default function UsersMain({ loaderData }: Pick<Route.ComponentProps, "loaderData">) {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [params] = useSearchParams();
  return <>
    <PageHeading title="Người dùng" description="Tra cứu tài khoản theo vai trò, tên hoặc email."
      action={<button className="mg-btn mg-primary" type="button" onClick={() => setOpen(true)}>+ Tạo Organiser</button>} />
    {message && <p className="mg-success" role="status">{message}</p>}
    <FilterBar>
      <input name="q" defaultValue={params.get("q") ?? ""} aria-label="Tên hoặc email" placeholder="Tìm theo tên hoặc email" />
      <select name="role" defaultValue={params.get("role") ?? ""} aria-label="Vai trò">
        <option value="">Tất cả vai trò</option>{Object.keys(roleHome).map(role => <option key={role}>{role}</option>)}
      </select>
    </FilterBar>
    <Table headers={[<SortLink field="fullName" defaultSort="-createdAt">Họ tên</SortLink>,
      <SortLink field="email" defaultSort="-createdAt">Email</SortLink>, "Vai trò", "Đơn vị", "SĐT", "Kích hoạt",
      <SortLink field="createdAt" defaultSort="-createdAt">Ngày tạo</SortLink>]}
      empty="Không có người dùng phù hợp.">
      {loaderData.items.length ? loaderData.items.map(user => <tr key={user.id}>
        {/* FR-AD-01: an account may hold several roles; isActivated = false is an inactive account (A4). */}
        <td><strong>{user.fullName}</strong></td><td>{user.email}</td><td>{(user.roles ?? [user.role]).join(", ")}</td>
        <td>{user.organization || "—"}</td><td>{user.phone || "—"}</td>
        <td>{user.isActivated === undefined ? "—" : user.isActivated ? "Đã kích hoạt" : "Chưa kích hoạt"}</td>
        <td>{displayDate(user.createdAt)}</td>
      </tr>) : null}
    </Table>
    <Pagination page={loaderData} noun="người dùng" />
    {open && <ActionDialog title="Tạo Organiser" submit="Tạo Organiser" intent="createOrganiser"
      close={() => setOpen(false)} onSuccess={value => setMessage(value ?? "")}>
      {fields => <AccountFields organiser fields={fields} />}
    </ActionDialog>}
  </>;
}
