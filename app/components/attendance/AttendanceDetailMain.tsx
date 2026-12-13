import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Link, useFetcher, useRevalidator, useSearchParams } from "react-router";
import {
  checkInLead,
  keywordError,
  validKeyword,
  type AttendanceRole,
  type AttendanceSession,
  type AttendanceSummary,
  type CheckInResult,
} from "../../attendance/contracts";
import { displayDate, type Page } from "../../management/contracts";
import { registrationStatuses, type SessionRegistration } from "../../registration/contracts";
import { FilterBar, Pagination, SortLink } from "../sharedcomponents/ManagementUI";
import AttendanceTotals from "./AttendanceTotals";

type Region<T> = { value: T | null; failed: boolean };
type Feedback = {
  ok?: boolean;
  intent?: string;
  result?: CheckInResult;
  fields?: Record<string, string>;
  message?: string;
  uncertain?: boolean;
  status?: number;
};
type Modal = "finalize" | SessionRegistration;

export default function AttendanceDetailMain({
  role,
  home,
  session,
  summary,
  people,
  now,
}: {
  role: AttendanceRole;
  home: string;
  session: AttendanceSession;
  summary: Region<AttendanceSummary>;
  people: Region<Page<SessionRegistration>>;
  now: number;
}) {
  const staff = role === "Staff";
  const fetcher = useFetcher<Feedback>();
  const recovery = useFetcher<{
    session: AttendanceSession;
    people: Region<Page<SessionRegistration>>;
    summary: Region<AttendanceSummary>;
  }>();
  const { state: readState, revalidate } = useRevalidator();
  const [search] = useSearchParams();
  const [modal, setModal] = useState<Modal | null>(null);
  const [keywordErrorText, setKeywordErrorText] = useState("");
  const [sample, setSample] = useState(now);
  const [previewBusy, setPreviewBusy] = useState(false);
  const lastKeyword = useRef("");
  const checkInInput = useRef<HTMLInputElement>(null);
  const reasonInput = useRef<HTMLTextAreaElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const handled = useRef<Feedback | undefined>(undefined);
  const modalTitleId = useId();

  useEffect(() => {
    const baseline = performance.now();
    const timer = window.setInterval(() => setSample(now + performance.now() - baseline), 1000);
    return () => window.clearInterval(timer);
  }, [now]);

  useEffect(() => {
    if (!modal) return;
    const element = dialog.current;
    if (element && !element.open) element.showModal();
    cancel.current?.focus();
  }, [modal]);

  useEffect(() => {
    if (staff) return;
    const refresh = () => {
      if (document.visibilityState === "visible") void revalidate();
    };
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [staff, revalidate]);

  useEffect(() => {
    if (fetcher.state !== "idle" || !fetcher.data || handled.current === fetcher.data) return;
    handled.current = fetcher.data;
    if (fetcher.data.ok) {
      dialog.current?.close();
      if (fetcher.data.intent === "check-in") {
        const input = checkInInput.current;
        if (input) {
          input.value = "";
          input.focus();
        }
      }
    } else if (fetcher.data.fields?.note) {
      reasonInput.current?.focus();
    } else if (fetcher.data.fields?.keyword) {
      checkInInput.current?.focus();
    }
    if (fetcher.data.status === 422) void revalidate();
  }, [fetcher.data, fetcher.state, revalidate]);

  const estimatedNow = Math.max(now, sample);
  const opens = Date.parse(session.startAt) - checkInLead;
  const ends = Date.parse(session.endAt);
  const inactive = session.eventStatus === "Cancelled";
  const canCheckIn =
    estimatedNow >= opens &&
    estimatedNow <= ends &&
    !inactive &&
    session.eventStatus !== "Completed";
  const canFinalize = estimatedNow > ends && !inactive;
  const canCorrect = !inactive && session.eventStatus !== "Completed";
  const busy = fetcher.state !== "idle";
  const feedback = fetcher.data;
  function openModal(value: Modal) {
    fetcher.reset();
    recovery.reset();
    setModal(value);
    if (value === "finalize") {
      setPreviewBusy(true);
      void revalidate().finally(() => setPreviewBusy(false));
    }
  }

  function recover() {
    if (!feedback?.uncertain) {
      void revalidate();
      return;
    }
    const query = new URLSearchParams();
    if (lastKeyword.current) query.set("q", lastKeyword.current);
    void recovery.load(home + "/" + session.id + "?" + query);
    void revalidate();
  }

  const recoveryBusy = recovery.state !== "idle" || readState !== "idle";
  const recoveryReady =
    recovery.data?.session.id === session.id &&
    !recovery.data.summary.failed &&
    !recovery.data.people.failed &&
    !recoveryBusy;
  const mutationsBlocked = busy || readState !== "idle" || (feedback?.uncertain && !recoveryReady);

  function submitCheckIn(event: FormEvent<HTMLFormElement>) {
    recovery.reset();
    const keyword = String(new FormData(event.currentTarget).get("keyword") ?? "").trim();
    if (!validKeyword(keyword)) {
      event.preventDefault();
      setKeywordErrorText(keywordError);
      checkInInput.current?.focus();
      return;
    }
    lastKeyword.current = keyword;
    setKeywordErrorText("");
  }

  const resultText = feedback?.result
    ? feedback.result.alreadyAttended
      ? `Đã check-in lúc ${displayDate(feedback.result.checkInAt)} · ${feedback.result.fullName}.`
      : `Đã ghi nhận ${feedback.result.fullName} lúc ${displayDate(feedback.result.checkInAt)}.`
    : feedback?.message;
  const currentKeywordError = keywordErrorText || (!modal && feedback?.fields?.keyword);
  const statuses = Object.entries(registrationStatuses).filter(
    ([status]) => !staff || ["Confirmed", "Attended", "Absent"].includes(status),
  );
  const attendanceLabel = (status: SessionRegistration["status"]) =>
    status === "Confirmed" ? "Chưa điểm danh" : registrationStatuses[status];

  return (
    <div className="at-detail">
      <p className="mg-breadcrumb">
        <Link className="mg-link" to={home}>
          ← {staff ? "Phiên điểm danh" : "Phiên của tôi"}
        </Link>
      </p>
      <header className="mg-heading">
        <div>
          <h1>{session.title}</h1>
          <p>{session.eventName}</p>
          <p>
            {displayDate(session.startAt)} – {displayDate(session.endAt)} (VN) · {session.venueName}
          </p>
        </div>
        {!staff && (
          <button
            type="button"
            className="mg-btn"
            disabled={readState !== "idle"}
            onClick={() => void revalidate()}
          >
            Làm mới
          </button>
        )}
      </header>

      {summary.value ? (
        <AttendanceTotals summary={summary.value} />
      ) : (
        <section className="mg-card">
          <p role="status">Không tải được tổng hợp điểm danh.</p>
          <button type="button" className="mg-link" onClick={() => void revalidate()}>
            Thử lại tổng hợp
          </button>
        </section>
      )}

      {staff && (
        <section className="mg-card at-check-in" aria-labelledby="at-check-in">
          <h2 id="at-check-in">Check-in</h2>
          <fetcher.Form method="post" noValidate className="at-entry" onSubmit={submitCheckIn}>
            <input type="hidden" name="intent" value="check-in" />
            <label className="mg-field">
              <span>Mã đăng ký hoặc email</span>
              <input
                ref={checkInInput}
                name="keyword"
                placeholder="Nhập mã đăng ký hoặc email"
                autoComplete="off"
                aria-invalid={!!currentKeywordError}
                aria-describedby={currentKeywordError ? "at-keyword-error" : "at-window"}
                onChange={() => setKeywordErrorText("")}
              />
              {currentKeywordError && (
                <span id="at-keyword-error" className="mg-field-error">
                  {currentKeywordError}
                </span>
              )}
            </label>
            <button
              type="submit"
              className="mg-btn mg-primary"
              disabled={!canCheckIn || mutationsBlocked}
            >
              {busy && fetcher.formData?.get("intent") === "check-in"
                ? "Đang ghi nhận…"
                : "Check-in"}
            </button>
          </fetcher.Form>
          <p className="mg-hint" id="at-window">
            {inactive
              ? "Sự kiện đã bị hủy."
              : session.eventStatus === "Completed"
                ? "Sự kiện đã hoàn tất."
                : !canCheckIn && estimatedNow > ends
                  ? "Đã hết giờ check-in."
                  : "Khung giờ check-in"}{" "}
            {inactive || session.eventStatus === "Completed"
              ? ""
              : `${displayDate(new Date(opens).toISOString())} – ${displayDate(session.endAt)} (VN)`}
          </p>
          <div aria-live="polite" role="status">
            {resultText && (!modal || feedback?.ok || feedback?.uncertain) && (
              <p className={feedback?.ok ? "mg-success" : "mg-error"}>{resultText}</p>
            )}
          </div>
          {feedback?.uncertain && !recoveryReady && !modal && (
            <button className="mg-btn" type="button" disabled={recoveryBusy} onClick={recover}>
              Làm mới trước khi gửi lại
            </button>
          )}
        </section>
      )}

      {!staff && <nav className="mg-tabs" aria-label="Chi tiết phiên">
        <Link to="?" aria-current="page">Người tham dự</Link><Link to="?tab=feedback">Đánh giá</Link>
      </nav>}
      <section aria-labelledby="at-people">
        <div className="mg-section-heading at-people-heading">
          <h2 id="at-people">{staff ? "Người đăng ký" : "Người tham dự"}</h2>
          {staff && (
            <div>
              <button
                className="mg-btn"
                type="button"
                disabled={!canFinalize || mutationsBlocked}
                onClick={() => openModal("finalize")}
              >
                Chốt điểm danh
              </button>
              {!canFinalize && !inactive && (
                <p className="mg-hint">Mở sau {displayDate(session.endAt)} (VN)</p>
              )}
            </div>
          )}
        </div>
        <FilterBar>
          <input
            type="search"
            name="q"
            defaultValue={search.get("q") ?? ""}
            aria-label="Tìm trong danh sách"
            placeholder="Tìm tên, email hoặc mã"
          />
          <select name="status" aria-label="Trạng thái" defaultValue={search.get("status") ?? ""}>
            <option value="">Tất cả trạng thái</option>
            {statuses.map(([status]) => (
              <option value={status} key={status}>
                {attendanceLabel(status as SessionRegistration["status"])}
              </option>
            ))}
          </select>
        </FilterBar>
        {people.value ? (
          <>
            <div
              className="mg-table at-people"
              role="region"
              aria-label="Danh sách người tham dự"
              tabIndex={0}
            >
              <table aria-label="Người tham dự">
                <thead>
                  <tr>
                    <th scope="col">Mã đăng ký</th>
                    <th scope="col">
                      <SortLink field="fullName" defaultSort="registeredAt">
                        Họ tên
                      </SortLink>
                    </th>
                    <th scope="col">Email</th>
                    <th scope="col">Trạng thái</th>
                    <th scope="col">
                      <SortLink field="registeredAt" defaultSort="registeredAt">
                        Giờ đăng ký
                      </SortLink>
                    </th>
                    <th scope="col">
                      <SortLink field="checkInAt" defaultSort="registeredAt">
                        Giờ check-in
                      </SortLink>
                    </th>
                    {staff && <th scope="col">Thao tác</th>}
                  </tr>
                </thead>
                <tbody>
                  {people.value.items.length ? (
                    people.value.items.map((person) => (
                      <tr key={person.id}>
                        <td data-label="Mã đăng ký">
                          <strong>{person.code}</strong>
                        </td>
                        <td data-label="Họ tên">{person.fullName}</td>
                        <td data-label="Email">{person.email || "—"}</td>
                        <td data-label="Trạng thái">
                          <span className={"at-status at-" + person.status}>
                            {attendanceLabel(person.status)}
                          </span>
                        </td>
                        <td data-label="Giờ đăng ký">{displayDate(person.registeredAt)}</td>
                        <td data-label="Giờ check-in">
                          {person.checkInAt ? displayDate(person.checkInAt) : "—"}
                        </td>
                        {staff && (
                          <td data-label="Thao tác">
                            {person.status === "Absent" && canCorrect ? (
                              <button
                                className="mg-link"
                                type="button"
                                disabled={mutationsBlocked}
                                onClick={() => openModal(person)}
                              >
                                Sửa trạng thái vắng
                              </button>
                            ) : (
                              "—"
                            )}
                          </td>
                        )}
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={staff ? 7 : 6}>Không có lượt đăng ký phù hợp.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <Pagination page={people.value} noun="lượt" />
          </>
        ) : (
          <section className="mg-card">
            <p role="status">Không tải được danh sách người tham dự.</p>
            <button type="button" className="mg-link" onClick={() => void revalidate()}>
              Thử lại danh sách
            </button>
          </section>
        )}
      </section>

      {staff && (
        <dialog
          ref={dialog}
          className="mg-dialog"
          aria-labelledby={modalTitleId}
          onCancel={(event) => {
            if (busy) event.preventDefault();
          }}
          onClose={() => setModal(null)}
        >
          {modal && (
            <>
              <h2 id={modalTitleId}>
                {modal === "finalize" ? "Chốt điểm danh" : "Sửa trạng thái vắng"}
              </h2>
              <fetcher.Form
                method="post"
                noValidate
                onSubmit={() => {
                  recovery.reset();
                  lastKeyword.current = modal === "finalize" ? "" : modal.code;
                }}
              >
                <input
                  type="hidden"
                  name="intent"
                  value={modal === "finalize" ? "finalize" : "correct"}
                />
                {modal === "finalize" ? (
                  <p>
                    {previewBusy || readState !== "idle"
                      ? "Đang đọc lại số lượt chưa điểm danh…"
                      : summary.value
                        ? `Dự kiến đánh dấu vắng ${summary.value.confirmed} người trong phiên ${session.title}.`
                        : "Chưa tải được số lượt dự kiến."}
                  </p>
                ) : (
                  <>
                    <input type="hidden" name="keyword" value={modal.code} />
                    <p>
                      {modal.fullName} · {modal.code} · {session.title}
                    </p>
                    <label className="mg-field at-reason">
                      <span>Lý do sửa *</span>
                      <textarea
                        ref={reasonInput}
                        name="note"
                        required
                        maxLength={500}
                        aria-invalid={!!feedback?.fields?.note}
                        aria-describedby={feedback?.fields?.note ? "at-note-error" : undefined}
                      />
                      {feedback?.fields?.note && (
                        <span className="mg-field-error" id="at-note-error">
                          {feedback.fields.note}
                        </span>
                      )}
                    </label>
                  </>
                )}
                {feedback?.message && !feedback.ok && (
                  <p className="mg-error" role="alert">
                    {feedback.message}
                  </p>
                )}
                {((feedback?.uncertain && !recoveryReady) ||
                  (modal === "finalize" && summary.failed)) && (
                  <button
                    className="mg-btn"
                    type="button"
                    disabled={recoveryBusy}
                    onClick={recover}
                  >
                    Làm mới
                  </button>
                )}
                <div className="mg-dialog-actions">
                  <button
                    ref={cancel}
                    type="button"
                    className="mg-btn"
                    onClick={() => dialog.current?.close()}
                    disabled={busy}
                  >
                    Quay lại
                  </button>
                  <button
                    type="submit"
                    className="mg-btn mg-primary"
                    disabled={
                      mutationsBlocked ||
                      (modal === "finalize"
                        ? previewBusy || !summary.value || !canFinalize
                        : !canCorrect)
                    }
                  >
                    {busy
                      ? "Đang ghi nhận…"
                      : modal === "finalize"
                        ? "Xác nhận chốt"
                        : "Xác nhận sửa"}
                  </button>
                </div>
              </fetcher.Form>
            </>
          )}
        </dialog>
      )}
    </div>
  );
}
