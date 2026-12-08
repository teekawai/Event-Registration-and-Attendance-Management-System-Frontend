import { useEffect, useId, useRef } from "react";
import { useNavigate } from "react-router";
import { registrationStatuses } from "../../registration/contracts";
import type { RegistrationDrawerData } from "../../registration/drawer.server";
import { vnClock, vnDate, vnTimeRange } from "../../registration/format";
import RegistrationBadge from "./RegistrationBadge";

const sources = { Web: "Web", XmlImport: "Nhập XML" } as const;

/**
 * "Chi tiết đăng ký" (FR-OR-07), shared by the Organiser/Admin registrations tab and the
 * Participant's own list. The URL owns its state (`reg`); closing navigates to `closeHref` and
 * gives focus back to the code that opened it (`data-reg`).
 */
export default function RegistrationDrawer({
  data,
  closeHref,
}: {
  data: RegistrationDrawerData;
  closeHref: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const navigate = useNavigate();
  const titleId = useId();
  const { id, detail, error } = data;
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => {
      element?.close();
      document.querySelector<HTMLElement>(`[data-reg="${id}"]`)?.focus();
    };
  }, [id]);
  // Close right away; the URL update then unmounts the drawer once the list has reloaded.
  const close = () => {
    dialog.current?.close();
    void navigate(closeHref, { preventScrollReset: true });
  };
  const at = (utc: string) => `${vnClock(utc)} ${vnDate(utc)}`;

  return (
    <dialog
      ref={dialog}
      className="mg-sheet"
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
    >
      <header className="mg-sheet-head">
        <div>
          <h2 id={titleId}>Chi tiết đăng ký</h2>
          {detail && (
            <p className="mg-sheet-code">
              <strong>{detail.code}</strong>
              <RegistrationBadge status={detail.status} position={detail.waitlistPosition} />
            </p>
          )}
        </div>
        <button type="button" className="mg-btn" onClick={close}>
          Đóng
        </button>
      </header>
      {error || !detail ? (
        <p className="mg-error" role="alert">
          {error}
        </p>
      ) : (
        <>
          <dl className="mg-sheet-details">
            <div>
              <dt>Người đăng ký</dt>
              <dd>{detail.fullName}</dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd>{detail.email}</dd>
            </div>
            {detail.phone && (
              <div>
                <dt>Số điện thoại</dt>
                <dd>{detail.phone}</dd>
              </div>
            )}
            <div>
              <dt>Phiên</dt>
              <dd>
                {detail.session.title}
                <br />
                <span className="mg-hint">
                  {vnDate(detail.session.startAt)} ·{" "}
                  {vnTimeRange(detail.session.startAt, detail.session.endAt)} ·{" "}
                  {detail.session.venueName}
                </span>
              </dd>
            </div>
            <div>
              <dt>Sự kiện</dt>
              <dd>{detail.event.name}</dd>
            </div>
            <div>
              <dt>Nguồn</dt>
              <dd>{sources[detail.source]}</dd>
            </div>
          </dl>
          <h3 className="mg-sheet-subtitle">Lịch sử trạng thái</h3>
          <ol className="mg-history">
            {detail.history.map((change, index) => (
              <li key={index}>
                <time dateTime={change.at}>{at(change.at)}</time>
                <strong>
                  {change.from ? registrationStatuses[change.from] : "—"} →{" "}
                  {registrationStatuses[change.to]}
                </strong>
                <span>{change.by}</span>
                {change.note && <span className="mg-hint">{change.note}</span>}
              </li>
            ))}
          </ol>
        </>
      )}
    </dialog>
  );
}
