import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import { displayDate, localDateTime, statuses, type Session, type Status, type User } from "../../management/contracts";
import EventFields from "./EventFields";
import RegistrationsTab from "./RegistrationsTab";
import { EligibilityTab, FeedbackTab, OutcomeError } from "../outcomes/OutcomeTabs";
import ReportDashboard from "../reports/ReportDashboard";
import XmlTab from "../reports/XmlTab";
import { AccountFields, ActionDialog, Field, PageHeading, SelectField, StatusBadge, Table, TextArea } from "../sharedcomponents/ManagementUI";
import type { Route } from "../../routes/+types/management-event-detail";

type Dialog =
  | { kind: "saveEvent" | "deleteEvent" }
  | { kind: "transition"; status: Status }
  | { kind: "saveSession"; session?: Session }
  | { kind: "deleteSession"; session: Session }
  | { kind: "assign"; session?: Session }
  | { kind: "unassign"; user: User; session?: Session };

const statusActions: Partial<Record<Status, string>> = {
  Published: "Công bố", RegistrationClosed: "Đóng đăng ký", Completed: "Hoàn tất", Cancelled: "Hủy sự kiện",
};

export default function EventDetailMain({ loaderData }: Pick<Route.ComponentProps, "loaderData">) {
  const { detail, admin, base, categories, organisers, venues, canPublish, canComplete, registrations, feedback: feedbackRegion, feedbackSessionId, eligibility, reports, assignPassword } = loaderData;
  const { event, sessions, staff, history, transitions } = detail;
  const [dialog, setDialog] = useState<Dialog>();
  const [message, setMessage] = useState("");
  const [search] = useSearchParams();
  const tab = search.get("tab") ?? "info";
  const filters = search.get("list");
  const back = base + (filters ? "?" + new URLSearchParams(filters) : "");
  const editable = event.status === "Draft" || event.status === "Published";
  const feedback = { close: () => setDialog(undefined), onSuccess: (text?: string) => setMessage(text ?? "") };
  const tabs = [["info", "Thông tin"], ["sessions", "Phiên"], ["staff", "Staff"], ["registrations", "Đăng ký"], ["feedback", "Đánh giá"], ["certificates", "Chứng nhận"], ["reports", "Thống kê"], ["xml", "XML"], ["history", "Lịch sử trạng thái"]];
  return <>
    <p className="mg-breadcrumb"><Link className="mg-link" to={back}>← Về danh sách sự kiện</Link></p>
    <PageHeading title={event.name} action={editable && <button className="mg-btn mg-primary" type="button" onClick={() => setDialog({ kind: "saveEvent" })}>Chỉnh sửa</button>} />
    <div className="mg-detail-actions">
      <StatusBadge status={event.status} />
      {transitions.map(status => <button type="button" key={status}
        className={status === "Cancelled" ? "mg-btn mg-delete-link" : "mg-btn"}
        onClick={() => setDialog({ kind: "transition", status })}
        disabled={(status === "Published" && !canPublish) || (status === "Completed" && !canComplete)}>
        {statusActions[status] ?? statuses[status]}
      </button>)}
      {admin && event.status === "Draft" && <button type="button" className="mg-btn mg-delete-link" onClick={() => setDialog({ kind: "deleteEvent" })}>Xóa bản nháp</button>}
    </div>
    {transitions.includes("Published") && !canPublish && <p className="mg-hint">
      {sessions.length ? "Cập nhật hạn đăng ký trước khi công bố." : "Thêm ít nhất một phiên để công bố."}
    </p>}
    {transitions.includes("Completed") && !canComplete && <p className="mg-hint">Có thể hoàn tất sau giờ kết thúc sự kiện.</p>}
    {message && <p className="mg-success" role="status">{message}</p>}
    <nav className="mg-tabs" aria-label="Chi tiết sự kiện">
      {tabs.map(([key, label]) => {
        const next = new URLSearchParams(search);
        if (key !== tab && ["feedback", "certificates", "reports", "xml"].some(item => item === key || item === tab)) {
          for (const param of ["q", "eligible", "rating", "sort", "page", "pageSize", "session", "view", "reg", "from", "to", "groupBy", "sessionId", "detailGroup", "detailStatus", "detailPage"]) next.delete(param);
        }
        next.set("tab", key);
        return <Link key={key} to={"?" + next} aria-current={tab === key ? "page" : undefined}>{label}</Link>;
      })}
    </nav>

    {tab === "sessions" ? <>
      <div className="mg-section-heading"><h2>Danh sách phiên</h2>
        {editable && <button type="button" className="mg-btn mg-primary" onClick={() => setDialog({ kind: "saveSession" })}>+ Thêm phiên</button>}
      </div>
      <Table headers={["Phiên", "Thời gian (VN)", "Địa điểm", "Chỗ tham dự", "Speaker", "Thao tác"]} empty="Chưa có phiên.">
        {sessions.length ? sessions.map(session => <tr key={session.id}>
          <td><strong>{session.title}</strong></td>
          <td>{displayDate(session.startAt)}<br />{displayDate(session.endAt)}</td>
          <td>{session.venueName}</td>
          <td>{session.confirmed + session.attended}/{session.capacity}<br /><span className="mg-hint">{session.waitlisted} chờ · {Math.max(0, session.capacity - session.confirmed - session.attended)} còn trống</span></td>
          <td>
            {session.speakers.map(user => <div key={user.id} className="mg-row-actions">
              <span>{user.fullName}{user.organization ? " · " + user.organization : ""}</span>
              <button className="mg-delete-link" type="button" onClick={() => setDialog({ kind: "unassign", user, session })} aria-label={"Gỡ Speaker " + user.fullName}>Gỡ</button>
            </div>)}
            <button type="button" className="mg-link" onClick={() => setDialog({ kind: "assign", session })}>+ Gán Speaker</button>
          </td>
          <td>{editable ? <div className="mg-row-actions">
            <button type="button" className="mg-link" onClick={() => setDialog({ kind: "saveSession", session })}>Sửa</button>
            <button type="button" className="mg-delete-link" onClick={() => setDialog({ kind: "deleteSession", session })}>Xóa</button>
          </div> : "—"}</td>
        </tr>) : null}
      </Table>
    </> : tab === "staff" ? <>
      <div className="mg-section-heading"><h2>Staff được phân công</h2><button type="button" className="mg-btn mg-primary" onClick={() => setDialog({ kind: "assign" })}>+ Thêm Staff</button></div>
      <Table headers={["Họ tên", "Email", "Đơn vị", "Thao tác"]} empty="Chưa phân công Staff.">
        {staff.length ? staff.map(user => <tr key={user.id}><td>{user.fullName}</td><td>{user.email}</td><td>{user.organization || "—"}</td><td>
          <button type="button" className="mg-delete-link" onClick={() => setDialog({ kind: "unassign", user })}>Gỡ</button>
        </td></tr>) : null}
      </Table>
    </> : tab === "registrations" ? <RegistrationsTab sessions={sessions} data={registrations} />
    : tab === "feedback" ? feedbackRegion?.value ? <FeedbackTab result={feedbackRegion.value} sessions={sessions} sessionId={feedbackSessionId} />
      : feedbackRegion?.error ? <OutcomeError message={feedbackRegion.error} /> : <p className="mg-card">Sự kiện chưa có phiên.</p>
    : tab === "certificates" ? eligibility?.value ? <EligibilityTab key={event.id} result={eligibility.value} />
      : <OutcomeError message={eligibility?.error ?? undefined} />
    : tab === "reports" && reports ? <ReportDashboard key={event.id} screen={reports} event={event}
      options={sessions.map(item => ({ id: item.id, label: item.title }))} />
    : tab === "xml" ? <XmlTab key={event.id} event={event} />
    : tab === "history" ? <Table headers={["Thời gian", "Trạng thái trước", "Trạng thái sau", "Người thực hiện", "Lý do"]}>
      {history.map((change, index) => <tr key={index}><td>{displayDate(change.at)}</td><td>{change.from ? <StatusBadge status={change.from} /> : "—"}</td>
        <td><StatusBadge status={change.to} /></td><td>{change.by}</td><td>{change.note || "—"}</td></tr>)}
    </Table> : <section className="mg-card mg-form-stack">
      <h2>Thông tin sự kiện</h2>
      <dl className="mg-details">
        <div><dt>Loại sự kiện</dt><dd>{event.categoryName}</dd></div>
        <div><dt>Organiser phụ trách</dt><dd>{event.organiserName}</dd></div>
        <div><dt>Bắt đầu (VN)</dt><dd>{displayDate(event.startAt)}</dd></div>
        <div><dt>Kết thúc (VN)</dt><dd>{displayDate(event.endAt)}</dd></div>
        <div><dt>Hạn đăng ký (VN)</dt><dd>{displayDate(event.registrationDeadline)}</dd></div>
      </dl>
      <div><h2>Mô tả</h2><p className="mg-description">{event.description || "—"}</p></div>
    </section>}

    {dialog?.kind === "saveEvent" && <ActionDialog {...feedback} title="Chỉnh sửa sự kiện" submit="Lưu" intent="saveEvent">
      {fields => <EventFields event={event} categories={categories} organisers={organisers} admin={admin} fields={fields} />}
    </ActionDialog>}
    {dialog?.kind === "deleteEvent" && <ActionDialog {...feedback} title={`Xóa ${event.name}?`} submit="Xóa bản nháp" intent="deleteEvent" destructive>
      {() => <p>Các phiên thuộc sự kiện cũng sẽ bị xóa.</p>}
    </ActionDialog>}
    {dialog?.kind === "transition" && <ActionDialog {...feedback} title={statusActions[dialog.status] ?? statuses[dialog.status]}
      submit={statusActions[dialog.status] ?? "Xác nhận"} intent="transition" destructive={dialog.status === "Cancelled"}>
      {fields => <><input type="hidden" name="status" value={dialog.status} />
        {dialog.status === "Cancelled" ? <>
          <p>Hủy {event.name} sẽ hủy các lượt đã xác nhận và đang chờ.</p>
          <TextArea label="Lý do hủy" name="note" required error={fields.note} />
        </> : <p>Xác nhận đổi trạng thái sự kiện {event.name}.</p>}
      </>}
    </ActionDialog>}
    {dialog?.kind === "saveSession" && <ActionDialog {...feedback} title={dialog.session ? "Sửa phiên" : "Thêm phiên"} submit="Lưu" intent="saveSession">
      {fields => <>
        {dialog.session && <input type="hidden" name="id" value={dialog.session.id} />}
        <Field label="Tiêu đề" name="title" defaultValue={dialog.session?.title} required error={fields.title} />
        <SelectField label="Địa điểm" name="venueId" defaultValue={dialog.session?.venueId ?? ""} required error={fields.venueId}>
          <option value="">Chọn địa điểm</option>{venues.map(venue => <option key={venue.id} value={venue.id}>{venue.name} ({venue.capacity} chỗ)</option>)}
        </SelectField>
        <Field label="Bắt đầu (VN)" name="startAt" type="datetime-local" step="1" defaultValue={localDateTime(dialog.session?.startAt ?? event.startAt)} required error={fields.startAt} />
        <Field label="Kết thúc (VN)" name="endAt" type="datetime-local" step="1" defaultValue={localDateTime(dialog.session?.endAt ?? event.endAt)} required error={fields.endAt} />
        <Field label="Sức chứa" name="capacity" type="number" min="1" defaultValue={dialog.session?.capacity} required error={fields.capacity} />
      </>}
    </ActionDialog>}
    {dialog?.kind === "deleteSession" && <ActionDialog {...feedback} title={`Xóa ${dialog.session.title}?`} submit="Xóa phiên" intent="deleteSession" destructive>
      {() => <><input type="hidden" name="id" value={dialog.session.id} /><p>Phiên sẽ được bỏ khỏi lịch sự kiện.</p></>}
    </ActionDialog>}
    {dialog?.kind === "assign" && <ActionDialog {...feedback} title={dialog.session ? "Gán Speaker" : "Thêm Staff"} submit="Phân công" intent="assign">
      {fields => <>
        {dialog.session && <input type="hidden" name="sessionId" value={dialog.session.id} />}
        <p className="mg-hint">{assignPassword ? "Nhập email để gán tài khoản hiện có. Nhập thêm họ tên và mật khẩu khi tạo tài khoản mới."
          : "Nhập email để gán tài khoản hiện có. Nhập thêm họ tên khi email chưa có tài khoản; hệ thống trả mã kích hoạt để gửi cho người được phân công."}</p>
        <AccountFields fields={fields} password={assignPassword} />
      </>}
    </ActionDialog>}
    {dialog?.kind === "unassign" && <ActionDialog {...feedback} title={`Gỡ phân công của ${dialog.user.fullName}?`} submit="Gỡ phân công" intent="unassign" destructive>
      {() => <><input type="hidden" name="id" value={dialog.user.id} />
        {dialog.session && <input type="hidden" name="sessionId" value={dialog.session.id} />}
        <p>Thao tác này chỉ gỡ phân công {dialog.session ? "khỏi phiên" : "khỏi sự kiện"}.</p>
      </>}
    </ActionDialog>}
  </>;
}
