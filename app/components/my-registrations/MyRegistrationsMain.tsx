import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { registrationStatuses, type MyRegistration } from "../../registration/contracts";
import { vnDate, vnTimeRange } from "../../registration/format";
import type { Route } from "../../routes/+types/my-registrations";
import { ActionDialog, FilterBar, PageHeading } from "../sharedcomponents/ManagementUI";
import RefreshButton from "../sharedcomponents/RefreshButton";
import RegistrationBadge from "../sharedcomponents/RegistrationBadge";
import RegistrationDrawer from "../sharedcomponents/RegistrationDrawer";
import FeedbackDialog from "../outcomes/FeedbackDialog";

const sorts = [
  ["sessionStartAt", "Giờ phiên sớm nhất"],
  ["-sessionStartAt", "Giờ phiên muộn nhất"],
  ["-registeredAt", "Đăng ký gần nhất"],
  ["registeredAt", "Đăng ký sớm nhất"],
] as const;

export default function MyRegistrationsMain({
  loaderData,
}: Pick<Route.ComponentProps, "loaderData">) {
  const { items, events, total, drawer } = loaderData;
  const [params] = useSearchParams();
  // The registration code opens the shared "Chi tiết đăng ký" drawer through `?reg=`.
  const withReg = (id: number | null) => {
    const next = new URLSearchParams(params);
    if (id === null) next.delete("reg");
    else next.set("reg", String(id));
    return "?" + next;
  };
  const [cancelling, setCancelling] = useState<MyRegistration>();
  const [reviewing, setReviewing] = useState<MyRegistration>();
  const [notice, setNotice] = useState<{ ok: boolean; text: string }>();
  // The "Hủy lượt" button disappears after cancelling; move focus to the outcome instead.
  // This runs after the dialog's own cleanup has returned focus to the trigger.
  const noticeRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (notice) noticeRef.current?.focus();
  }, [notice]);
  return (
    <>
      <PageHeading
        title="Đăng ký của tôi"
        description="Theo dõi mã đăng ký, vị trí chờ và lịch các phiên của bạn."
        action={<RefreshButton />}
      />
      <div aria-live="polite" ref={noticeRef} tabIndex={-1} className="pb-notice">
        {notice && <p className={notice.ok ? "mg-success" : "mg-error"}>{notice.text}</p>}
      </div>
      {total > 0 && (
        <FilterBar hasSort submitButton={false}>
          <select name="status" defaultValue={params.get("status") ?? ""} aria-label="Trạng thái">
            <option value="">Tất cả trạng thái</option>
            {Object.entries(registrationStatuses).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <select name="eventId" defaultValue={params.get("eventId") ?? ""} aria-label="Sự kiện">
            <option value="">Tất cả sự kiện</option>
            {events.map((event) => (
              <option key={event.id} value={event.id}>
                {event.name}
              </option>
            ))}
          </select>
          <select
            name="sort"
            defaultValue={params.get("sort") ?? "sessionStartAt"}
            aria-label="Sắp xếp"
          >
            {sorts.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </FilterBar>
      )}
      {items.length ? (
        <ul className="pb-registrations pb-list">
          {items.map((item) => (
            <li key={item.id} className="pb-registration">
              <div>
                <h2>{item.sessionTitle}</h2>
                <p className="pb-muted">
                  {item.eventName} · {vnDate(item.sessionStartAt)}
                </p>
                <p className="pb-muted">
                  {item.venueName} · {vnTimeRange(item.sessionStartAt, item.sessionEndAt)}
                </p>
              </div>
              <div>
                <RegistrationBadge status={item.status} position={item.waitlistPosition} />
              </div>
              <div className="pb-code">
                <span>Mã đăng ký</span>
                <strong>
                  <Link
                    className="pb-code-link"
                    to={withReg(item.id)}
                    preventScrollReset
                    data-reg={item.id}
                    title="Xem chi tiết đăng ký"
                  >
                    {item.code}
                  </Link>
                </strong>
              </div>
              <div className="pb-registration-action">
                {item.canFeedback && <button type="button" className="mg-btn mg-primary" onClick={() => setReviewing(item)}>Đánh giá</button>}
                {item.canCancel && (
                  <button type="button" className="mg-btn" onClick={() => setCancelling(item)}>
                    Hủy lượt
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      ) : total ? (
        <section className="pb-state pb-list" role="status">
          <h2>Không có lượt đăng ký phù hợp</h2>
          <Link className="mg-btn" to="?">
            Xóa bộ lọc
          </Link>
        </section>
      ) : (
        <section className="pb-state" role="status">
          <h2>Bạn chưa đăng ký phiên nào</h2>
          <Link className="mg-btn mg-primary" to="/events">
            Khám phá sự kiện
          </Link>
        </section>
      )}
      {drawer && <RegistrationDrawer data={drawer} closeHref={withReg(null)} />}
      {reviewing && <FeedbackDialog key={reviewing.id} item={reviewing}
        canFeedback={items.some(item => item.id === reviewing.id && item.canFeedback)}
        close={() => setReviewing(undefined)}
        onOutcome={(ok, text) => setNotice({ ok, text })} />}
      {cancelling && (
        <ActionDialog
          title={`Hủy lượt ${cancelling.sessionTitle}?`}
          intent="cancel"
          submit="Xác nhận hủy"
          dismiss="Giữ đăng ký"
          destructive
          close={() => setCancelling(undefined)}
          onSuccess={(text) => setNotice({ ok: true, text: text ?? "Đã hủy lượt đăng ký" })}
          // 403/422 make this cancellation obsolete: close it and explain on the page.
          onFailure={(feedback) => {
            if (feedback.status !== 403 && feedback.status !== 422) return false;
            setNotice({ ok: false, text: feedback.message ?? "Không thể hủy lượt này." });
            return true;
          }}
        >
          {() => (
            <>
              <input type="hidden" name="id" value={cancelling.id} />
              <p>
                {cancelling.eventName} · {vnDate(cancelling.sessionStartAt)} ·{" "}
                {vnTimeRange(cancelling.sessionStartAt, cancelling.sessionEndAt)}
              </p>
              <p>
                {cancelling.status === "Confirmed"
                  ? "Bạn sẽ mất chỗ đã xác nhận."
                  : "Bạn sẽ rời danh sách chờ."}
              </p>
            </>
          )}
        </ActionDialog>
      )}
    </>
  );
}
