import { useState } from "react";
import { useSearchParams } from "react-router";
import common from "../../i18n/messages/common";
import management from "../../i18n/messages/management";
import { useT } from "../../i18n/useT";
import type { Category, Venue } from "../../management/contracts";
import { ActionDialog, Field, FilterBar, PageHeading, Pagination, SortLink, Table, TextArea } from "../sharedcomponents/ManagementUI";
import type { Route } from "../../routes/+types/management-catalogue";

export default function CatalogueMain({ loaderData }: Pick<Route.ComponentProps, "loaderData">) {
  const [dialog, setDialog] = useState<{ kind: "edit" | "delete"; item?: Category | Venue }>();
  const [message, setMessage] = useState("");
  const [params] = useSearchParams();
  const t = useT(management);
  const c = useT(common);
  const category = loaderData.kind === "category";
  const title = category ? c.categories : c.venues;
  const items = category ? loaderData.items : loaderData.page.items;
  return <>
    <PageHeading title={title} description={category ? t.categoriesIntro : t.venuesIntro}
      action={<button type="button" className="mg-btn mg-primary" onClick={() => setDialog({ kind: "edit" })}>{category ? t.addCategoryButton : t.addVenueButton}</button>} />
    {message && <p className="mg-success" role="status">{message}</p>}
    {!category && <FilterBar>
      <input name="q" aria-label={t.venueSearchLabel} placeholder={t.venueSearchPlaceholder} defaultValue={params.get("q") ?? ""} />
      <input name="capacityMin" aria-label={t.minCapacity} placeholder={t.minCapacity} min="1" type="number" defaultValue={params.get("capacityMin") ?? ""} />
    </FilterBar>}
    <Table headers={category ? [t.name, t.description, t.eventCount, t.actions] : [
      <SortLink field="name" defaultSort="name">{t.name}</SortLink>, t.address,
      <SortLink field="capacity" defaultSort="name">{t.capacity}</SortLink>, t.actions]}>
      {items.length ? items.map(item => <tr key={item.id}>
        <td><strong>{item.name}</strong></td>
        {"description" in item ? <><td>{item.description || "—"}</td><td>{item.eventCount}</td></> : <><td>{item.address}</td><td>{item.capacity}</td></>}
        <td><div className="mg-row-actions">
          <button type="button" className="mg-link" onClick={() => setDialog({ kind: "edit", item })} aria-label={t.editItem(item.name)}>{t.edit}</button>
          <button type="button" className="mg-delete-link" onClick={() => setDialog({ kind: "delete", item })} aria-label={t.deleteItem(item.name)}>{t.remove}</button>
        </div></td>
      </tr>) : null}
    </Table>
    {!category && <Pagination page={loaderData.page} noun={t.venuesNoun} />}
    {dialog?.kind === "edit" && <ActionDialog title={category ? (dialog.item ? t.editCategoryTitle : t.addCategoryTitle) : (dialog.item ? t.editVenueTitle : t.addVenueTitle)}
      intent="save" submit={t.save}
      close={() => setDialog(undefined)} onSuccess={text => setMessage(text ?? "")}>
      {fields => <>
        {dialog.item && <input type="hidden" name="id" value={dialog.item.id} />}
        <Field label={t.name} name="name" defaultValue={dialog.item?.name} error={fields.name} required />
        {category
          ? <TextArea label={t.description} name="description" defaultValue={dialog.item && "description" in dialog.item ? dialog.item.description : ""} error={fields.description} />
          : <>
            <Field label={t.address} name="address" defaultValue={dialog.item && "address" in dialog.item ? dialog.item.address : ""} error={fields.address} required />
            <Field label={t.capacity} name="capacity" type="number" min="1" defaultValue={dialog.item && "capacity" in dialog.item ? dialog.item.capacity : ""} error={fields.capacity} required />
          </>}
      </>}
    </ActionDialog>}
    {dialog?.kind === "delete" && dialog.item && <ActionDialog title={t.deleteTitle(dialog.item.name)} intent="delete" submit={t.remove} destructive
      close={() => setDialog(undefined)} onSuccess={text => setMessage(text ?? "")}>
      {() => <><input type="hidden" name="id" value={dialog.item!.id} /><p>{t.recordNote}</p></>}
    </ActionDialog>}
  </>;
}
