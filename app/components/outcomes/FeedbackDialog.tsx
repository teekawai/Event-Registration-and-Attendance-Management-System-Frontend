import { useEffect, useId, useRef, useState } from "react";
import { useFetcher, useLocation, useRevalidator } from "react-router";
import { commentLimit } from "../../outcomes/contracts";
import type { MyRegistration } from "../../registration/contracts";
import { vnDate } from "../../registration/format";

type FeedbackResult = {
  ok?: boolean;
  message?: string;
  fields?: Record<string, string>;
  status?: number;
  uncertain?: boolean;
};

export default function FeedbackDialog({
  item,
  canFeedback,
  close,
  onOutcome,
}: {
  item: MyRegistration;
  canFeedback: boolean;
  close: () => void;
  onOutcome: (ok: boolean, message: string) => void;
}) {
  const fetcher = useFetcher<FeedbackResult>();
  const { revalidate } = useRevalidator();
  const location = useLocation();
  const verification = useFetcher<{ items: MyRegistration[]; verificationFailed: boolean }>();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const previous = useRef<FeedbackResult>(undefined);
  const id = useId();
  const busy = fetcher.state !== "idle";
  const result = fetcher.data;
  const uncertain = result?.uncertain || result?.status === 503;
  const checking = verification.state !== "idle";
  const checked = !!verification.data && !verification.data.verificationFailed && !checking;
  const verified = verification.data?.items.some(
    (entry) => entry.id === item.id && entry.canFeedback,
  );
  const count = [...comment].length;
  useEffect(() => {
    const element = dialog.current;
    const trigger = document.activeElement;
    element?.showModal();
    return () => {
      element?.close();
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus();
    };
  }, []);
  useEffect(() => {
    if (busy || !result || previous.current === result) return;
    previous.current = result;
    if (result.ok || result.status === 409 || result.status === 422 || result.status === 403) {
      if (!result.ok) void revalidate();
      onOutcome(!!result.ok, result.message ?? "Đã gửi đánh giá.");
      close();
    } else if (result.fields) {
      dialog.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
    }
  }, [busy, result, revalidate, onOutcome, close]);

  return (
    <dialog
      ref={dialog}
      className="mg-dialog"
      aria-labelledby={id}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) close();
      }}
    >
      <h2 id={id}>Đánh giá phiên</h2>
      <p>
        {item.sessionTitle} · {vnDate(item.sessionStartAt)}
      </p>
      <fetcher.Form method="post" noValidate onSubmit={() => verification.reset()}>
        <input type="hidden" name="intent" value="feedback" />
        <input type="hidden" name="id" value={item.id} />
        <fieldset className="oc-stars">
          <legend>Điểm đánh giá</legend>
          <div>
            {[1, 2, 3, 4, 5].map((value) => (
              <label key={value} className={value <= rating ? "oc-selected" : ""}>
                <input
                  type="radio"
                  name="rating"
                  value={value}
                  checked={value === rating}
                  onChange={() => setRating(value)}
                  aria-label={value + " sao"}
                  aria-invalid={!!result?.fields?.rating}
                  aria-describedby={result?.fields?.rating ? id + "-rating" : undefined}
                />
                <span aria-hidden="true">★</span>
              </label>
            ))}
          </div>
          <p aria-live="polite">{rating ? rating + " trên 5 sao" : "Chưa chọn sao"}</p>
          {result?.fields?.rating && (
            <p className="mg-field-error" id={id + "-rating"}>
              {result.fields.rating}
            </p>
          )}
        </fieldset>
        <label className="mg-field">
          <span>Nhận xét (tùy chọn)</span>
          <textarea
            name="comment"
            rows={4}
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            aria-invalid={count > commentLimit || !!result?.fields?.comment}
            aria-describedby={id + "-comment"}
          />
          <span id={id + "-comment"} className={count > commentLimit ? "mg-field-error" : ""}>
            {count.toLocaleString("vi-VN")} / 1.000 ký tự {result?.fields?.comment}
          </span>
        </label>
        <p className="oc-note">Bạn chỉ có thể gửi một lần.</p>
        {result?.message && !result.ok && (
          <p className="mg-error" role="alert">
            {result.message}
          </p>
        )}
        {uncertain && (!checked || !verified) && (
          <p role="status">
            {checked && !verified ? (
              "Lượt này hiện không còn quyền gửi đánh giá."
            ) : (
              <button
                type="button"
                className="mg-btn"
                onClick={() => {
                  const query = new URLSearchParams(location.search);
                  query.set("verifyFeedback", String(item.id));
                  void verification.load(location.pathname + "?" + query);
                }}
                disabled={checking}
              >
                {checking ? "Đang kiểm tra…" : "Kiểm tra lại quyền đánh giá"}
              </button>
            )}
          </p>
        )}
        {uncertain && verification.data?.verificationFailed && !checking && (
          <p className="mg-error" role="status">
            Chưa kiểm tra được quyền đánh giá. Thử lại khi có kết nối.
          </p>
        )}
        <div className="mg-dialog-actions">
          <button type="button" className="mg-btn" disabled={busy} onClick={close}>
            Hủy
          </button>
          <button
            type="submit"
            className="mg-btn mg-primary"
            disabled={
              busy || count > commentLimit || !canFeedback || (uncertain && (!checked || !verified))
            }
          >
            {busy ? "Đang gửi…" : "Gửi đánh giá"}
          </button>
        </div>
      </fetcher.Form>
    </dialog>
  );
}
