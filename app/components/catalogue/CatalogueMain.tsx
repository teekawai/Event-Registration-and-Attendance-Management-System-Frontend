import { useState } from "react";
import { useSearchParams } from "react-router";
import type { Category, Venue } from "../../management/contracts";
import { ActionDialog, Field, FilterBar, PageHeading, Pagination, SortLink, Table, TextArea } from "../sharedcomponents/ManagementUI";
import type { Route } from "../../routes/+types/management-catalogue";

export default function CatalogueMain({ loaderData }: Pick<Route.ComponentProps, "loaderData">) {
  const [dialog, setDialog] = useState<{ kind: "edit" | "delete"; item?: Category | Venue }>();
  const [message, setMessage] = useState("");
  const [params] = useSearchParams();
  const category = loaderData.kind === "category";
  const title = category ? "Loại sự kiện" : "Địa điểm";
  const entity = category ? "loại sự kiện" : "địa điểm";
  const items = category ? loaderData.items : loaderData.page.items;
  return <>
    <PageHeading title={title} description={category ? "Quản lý danh mục dùng để phân loại sự kiện." : "Quản lý địa chỉ và sức chứa của các địa điểm."}
      action={<button type="button" className="mg-btn mg-primary" onClick={() => setDialog({ kind: "edit" })}>+ Thêm {entity}</button>} />
    {message && <p className="mg-success" role="status">{message}</p>}
    {!category && <FilterBar>
      <input name="q" aria-label="Tên hoặc địa chỉ" placeholder="Tìm tên hoặc địa chỉ" defaultValue={params.get("q") ?? ""} />
      <input name="capacityMin" aria-label="Sức chứa tối thiểu" placeholder="Sức chứa tối thiểu" min="1" type="number" defaultValue={params.get("capacityMin") ?? ""} />
    </FilterBar>}
    <Table headers={category ? ["Tên", "Mô tả", "Số sự kiện", "Thao tác"] : [
      <SortLink field="name" defaultSort="name">Tên</SortLink>, <SortLink field="address" defaultSort="name">Địa chỉ</SortLink>,
      <SortLink field="capacity" defaultSort="name">Sức chứa</SortLink>, "Thao tác"]}>
      {items.length ? items.map(item => <tr key={item.id}>
        <td><strong>{item.name}</strong></td>
        {"description" in item ? <><td>{item.description || "—"}</td><td>{item.eventCount}</td></> : <><td>{item.address}</td><td>{item.capacity}</td></>}
        <td><div className="mg-row-actions">
          <button type="button" className="mg-link" onClick={() => setDialog({ kind: "edit", item })} aria-label={"Sửa " + item.name}>Sửa</button>
          <button type="button" className="mg-delete-link" onClick={() => setDialog({ kind: "delete", item })} aria-label={"Xóa " + item.name}>Xóa</button>
        </div></td>
      </tr>) : null}
    </Table>
    {!category && <Pagination page={loaderData.page} noun="địa điểm" />}
    {dialog?.kind === "edit" && <ActionDialog title={(dialog.item ? "Sửa " : "Thêm ") + entity} intent="save" submit="Lưu"
      close={() => setDialog(undefined)} onSuccess={text => setMessage(text ?? "")}>
      {fields => <>
        {dialog.item && <input type="hidden" name="id" value={dialog.item.id} />}
        <Field label="Tên" name="name" defaultValue={dialog.item?.name} error={fields.name} required />
        {category
          ? <TextArea label="Mô tả" name="description" defaultValue={dialog.item && "description" in dialog.item ? dialog.item.description : ""} error={fields.description} />
          : <>
            <Field label="Địa chỉ" name="address" defaultValue={dialog.item && "address" in dialog.item ? dialog.item.address : ""} error={fields.address} required />
            <Field label="Sức chứa" name="capacity" type="number" min="1" defaultValue={dialog.item && "capacity" in dialog.item ? dialog.item.capacity : ""} error={fields.capacity} required />
          </>}
      </>}
    </ActionDialog>}
    {dialog?.kind === "delete" && dialog.item && <ActionDialog title={`Xóa ${dialog.item.name}?`} intent="delete" submit="Xóa" destructive
      close={() => setDialog(undefined)} onSuccess={text => setMessage(text ?? "")}>
      {() => <><input type="hidden" name="id" value={dialog.item!.id} /><p>Bản ghi sẽ được ẩn khỏi danh sách và các lựa chọn mới.</p></>}
    </ActionDialog>}
  </>;
}
