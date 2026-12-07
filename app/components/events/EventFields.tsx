import { Link } from "react-router";
import { localDateTime, type Category, type Event, type User } from "../../management/contracts";
import { Field, SelectField, TextArea } from "../sharedcomponents/ManagementUI";

export default function EventFields({ event, categories, organisers, admin, fields }: {
  event?: Event; categories: Category[]; organisers: User[]; admin: boolean; fields: Record<string, string>;
}) {
  const categoryPresent = categories.some(item => item.id === event?.categoryId);
  return <>
    <Field label="Tên sự kiện" name="name" placeholder="Nhập tên sự kiện" defaultValue={event?.name} error={fields.name} required />
    <div className="mg-fields">
      <SelectField label="Loại sự kiện" name="categoryId" defaultValue={event?.categoryId ?? ""} error={fields.categoryId} required>
        <option value="">Chọn loại</option>
        {event && !categoryPresent && <option value={event.categoryId}>{event.categoryName}</option>}
        {categories.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
      </SelectField>
      {admin ? <SelectField label="Organiser phụ trách" name="organiserId" defaultValue={event?.organiserId ?? ""} error={fields.organiserId} required>
        <option value="">Họ tên – Đơn vị</option>
        {organisers.map(item => <option key={item.id} value={item.id}>{item.fullName} – {item.organization || "—"}</option>)}
      </SelectField> : <input type="hidden" name="organiserId" value={event?.organiserId ?? ""} />}
    </div>
    {admin && !categories.length && <p>Thêm một loại trong <Link className="mg-link" to="/admin/categories">Loại sự kiện</Link>.</p>}
    {admin && !organisers.length && <p>Tạo Organiser trong <Link className="mg-link" to="/admin/users">Người dùng</Link>.</p>}
    <TextArea label="Mô tả" name="description" placeholder="Nhập mô tả" defaultValue={event?.description} error={fields.description} rows={3} />
    <div className="mg-section-intro"><h2>Lịch sự kiện</h2><p>Giờ Việt Nam (UTC+7)</p></div>
    <div className="mg-fields">
      <Field label="Bắt đầu" name="startAt" type="datetime-local" step="1" defaultValue={event ? localDateTime(event.startAt) : undefined} error={fields.startAt} required />
      <Field label="Kết thúc" name="endAt" type="datetime-local" step="1" defaultValue={event ? localDateTime(event.endAt) : undefined} error={fields.endAt} required />
      <Field label="Hạn đăng ký" name="registrationDeadline" type="datetime-local" step="1"
        defaultValue={event ? localDateTime(event.registrationDeadline) : undefined} error={fields.registrationDeadline} required />
    </div>
  </>;
}
