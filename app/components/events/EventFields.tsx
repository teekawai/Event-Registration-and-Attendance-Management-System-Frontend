import { Link } from "react-router";
import common from "../../i18n/messages/common";
import management from "../../i18n/messages/management";
import publicText from "../../i18n/messages/public";
import { useT } from "../../i18n/useT";
import { localDateTime, type Category, type Event, type User } from "../../management/contracts";
import { Field, SelectField, TextArea } from "../sharedcomponents/ManagementUI";

export default function EventFields({ event, categories, organisers, admin, fields }: {
  event?: Event; categories: Category[]; organisers: User[]; admin: boolean; fields: Record<string, string>;
}) {
  const t = useT(management);
  const c = useT(common);
  const p = useT(publicText);
  const categoryPresent = categories.some(item => item.id === event?.categoryId);
  return <>
    <Field label={p.eventNameLabel} name="name" placeholder={t.eventNamePlaceholder} defaultValue={event?.name} error={fields.name} required />
    <div className="mg-fields">
      <SelectField label={p.eventCategory} name="categoryId" defaultValue={event?.categoryId ?? ""} error={fields.categoryId} required>
        <option value="">{t.chooseCategory}</option>
        {event && !categoryPresent && <option value={event.categoryId}>{event.categoryName}</option>}
        {categories.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
      </SelectField>
      {admin ? <SelectField label={t.responsibleOrganiser} name="organiserId" defaultValue={event?.organiserId ?? ""} error={fields.organiserId} required>
        <option value="">{t.organiserOption}</option>
        {organisers.map(item => <option key={item.id} value={item.id}>{item.fullName} – {item.organization || "—"}</option>)}
      </SelectField> : <input type="hidden" name="organiserId" value={event?.organiserId ?? ""} />}
    </div>
    {admin && !categories.length && <p>{t.addCategoryBefore}<Link className="mg-link" to="/admin/categories">{c.categories}</Link>.</p>}
    {admin && !organisers.length && <p>{t.addOrganiserBefore}<Link className="mg-link" to="/admin/users">{c.users}</Link>.</p>}
    <TextArea label={t.description} name="description" placeholder={t.descriptionPlaceholder} defaultValue={event?.description} error={fields.description} rows={3} />
    <div className="mg-section-intro"><h2>{t.eventSchedule}</h2><p>{t.vietnamTime}</p></div>
    <div className="mg-fields">
      <Field label={t.start} name="startAt" type="datetime-local" step="1" defaultValue={event ? localDateTime(event.startAt) : undefined} error={fields.startAt} required />
      <Field label={t.end} name="endAt" type="datetime-local" step="1" defaultValue={event ? localDateTime(event.endAt) : undefined} error={fields.endAt} required />
      <Field label={p.registrationDeadline} name="registrationDeadline" type="datetime-local" step="1"
        defaultValue={event ? localDateTime(event.registrationDeadline) : undefined} error={fields.registrationDeadline} required />
    </div>
  </>;
}
