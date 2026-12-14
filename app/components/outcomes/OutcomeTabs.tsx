import { useState } from "react";
import { Form, Link, useSearchParams } from "react-router";
import { displayDate, type Session } from "../../management/contracts";
import type { Eligibility, FeedbackList } from "../../outcomes/contracts";
import { ActionDialog, Pagination } from "../sharedcomponents/ManagementUI";
import "../../assets/outcomes.css";

const formatAverage = new Intl.NumberFormat("vi-VN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function OutcomeError({ message = "Không thể tải dữ liệu." }: { message?: string }) {
  const [query] = useSearchParams();
  return (
    <div className="mg-card" role="alert">
      <p>{message}</p>
      <Link to={"?" + query} reloadDocument className="mg-link">
        Thử lại
      </Link>
    </div>
  );
}

export function FeedbackTab({
  result,
  sessions,
  sessionId,
  anonymous,
}: {
  result: FeedbackList;
  sessions?: Session[];
  sessionId?: number;
  anonymous?: boolean;
}) {
  const [query] = useSearchParams();
  const reset = new URLSearchParams(query);
  for (const key of ["rating", "sort", "page"]) reset.delete(key);
  return (
    <section aria-labelledby="oc-feedback-title">
      <h2 id="oc-feedback-title">Đánh giá</h2>
      <div className="mg-card oc-summary">
        {result.averageRating === null ? (
          "Chưa có đánh giá"
        ) : (
          <>
            <strong>{formatAverage.format(result.averageRating)}/5</strong>
            <span>{result.totalFeedback} lượt đánh giá</span>
          </>
        )}
      </div>
      <Form method="get" className="mg-filters" key={query.toString()}>
        <input type="hidden" name="tab" value="feedback" />
        {query.has("list") && <input type="hidden" name="list" value={query.get("list") ?? ""} />}
        {sessions && (
          <select
            name="session"
            aria-label="Phiên"
            defaultValue={sessionId}
            onChange={(event) => event.currentTarget.form?.requestSubmit()}
          >
            {sessions.map((session) => (
              <option key={session.id} value={session.id}>
                {session.title}
              </option>
            ))}
          </select>
        )}
        <select name="rating" aria-label="Số sao" defaultValue={query.get("rating") ?? ""}>
          <option value="">Tất cả điểm</option>
          {[1, 2, 3, 4, 5].map((value) => (
            <option key={value} value={value}>
              {value} sao
            </option>
          ))}
        </select>
        <select name="sort" aria-label="Sắp xếp" defaultValue={query.get("sort") ?? "-createdAt"}>
          <option value="-createdAt">Mới nhất</option>
          <option value="createdAt">Cũ nhất</option>
          <option value="-rating">Điểm cao nhất</option>
          <option value="rating">Điểm thấp nhất</option>
        </select>
        <button className="mg-btn" type="submit">
          Lọc
        </button>
        {(query.get("rating") || query.get("sort") || query.get("page")) && (
          <Link to={"?" + reset} className="mg-link">
            Xóa bộ lọc
          </Link>
        )}
      </Form>
      {result.page.items.length ? (
        <ul className="oc-results">
          {result.page.items.map((item) => (
            <li key={item.id} className="mg-card">
              <div className="oc-line">
                <strong>{anonymous ? "Ẩn danh" : (item.participantName ?? "—")}</strong>
                <span className="oc-rating">★ {item.rating}/5</span>
                <time dateTime={item.createdAt}>{displayDate(item.createdAt)}</time>
              </div>
              <p className="oc-comment">{item.comment || "Chỉ chấm sao"}</p>
            </li>
          ))}
        </ul>
      ) : (
        result.totalFeedback > 0 && <p className="mg-card">Không có đánh giá phù hợp.</p>
      )}
      {result.page.total > 0 && <Pagination page={result.page} noun="đánh giá" />}
    </section>
  );
}

export function EligibilityTab({ result }: { result: Eligibility }) {
  const [query] = useSearchParams();
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const reset = new URLSearchParams(query);
  for (const key of ["q", "eligible", "sort", "page"]) reset.delete(key);

  return (
    <section aria-labelledby="oc-eligibility-title">
      <div className="mg-section-heading">
        <h2 id="oc-eligibility-title">Chứng nhận</h2>
        <button
          type="button"
          className="mg-btn mg-primary"
          disabled={!result.completed}
          onClick={() => setOpen(true)}
        >
          Cấp cho tất cả người đủ điều kiện
        </button>
      </div>
      {!result.completed && <p className="oc-note">Chỉ xét sau khi sự kiện hoàn thành.</p>}
      {message && (
        <p className="mg-success" role="status">
          {message}
        </p>
      )}
      <div className="oc-counts">
        <div className="mg-card">
          <span>Đủ điều kiện</span>
          <strong>{result.eligibleCount}</strong>
        </div>
        <div className="mg-card">
          <span>Đã cấp</span>
          <strong>{result.issuedCount}</strong>
        </div>
      </div>
      <Form method="get" className="mg-filters" key={query.toString()}>
        <input type="hidden" name="tab" value="certificates" />
        {query.has("list") && <input type="hidden" name="list" value={query.get("list") ?? ""} />}
        <input
          name="q"
          type="search"
          aria-label="Tên hoặc email"
          placeholder="Tìm tên hoặc email"
          defaultValue={query.get("q") ?? ""}
        />
        <select name="eligible" aria-label="Điều kiện" defaultValue={query.get("eligible") ?? ""}>
          <option value="">Tất cả điều kiện</option>
          <option value="true">Đủ điều kiện</option>
          <option value="false">Chưa đủ điều kiện</option>
        </select>
        <select name="sort" aria-label="Sắp xếp tên" defaultValue={query.get("sort") ?? "fullName"}>
          <option value="fullName">Tên A–Z</option>
          <option value="-fullName">Tên Z–A</option>
        </select>
        <button type="submit" className="mg-btn">
          Lọc
        </button>
        {(query.get("q") || query.get("eligible") || query.get("sort")) && (
          <Link to={"?" + reset} className="mg-link">
            Xóa bộ lọc
          </Link>
        )}
      </Form>
      {result.rows.items.length ? (
        <div className="mg-table oc-table">
          <table aria-label="Điều kiện chứng nhận">
            <thead>
              <tr>
                <th scope="col">Người tham gia</th>
                <th scope="col">Phiên có mặt</th>
                <th scope="col">Điều kiện</th>
                <th scope="col">Trạng thái cấp</th>
              </tr>
            </thead>
            <tbody>
              {result.rows.items.map((row) => (
                <tr key={row.participantId}>
                  <td data-label="Người tham gia">
                    <div>
                      <strong>{row.fullName}</strong>
                      <br />
                      {row.email}
                    </div>
                  </td>
                  <td data-label="Phiên có mặt">
                    {row.totalSessions === null
                      ? row.attended
                      : `${row.attended}/${row.totalSessions}`}
                  </td>
                  <td data-label="Điều kiện">
                    {row.eligible ? "Đủ điều kiện" : "Chưa đủ điều kiện"}
                  </td>
                  <td data-label="Trạng thái cấp">
                    {row.certificateId === null ? (
                      "Chưa cấp"
                    ) : (
                      <Link className="mg-link" to={"/certificates/" + row.certificateId}>
                        Đã cấp · Xem chứng nhận
                      </Link>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="mg-card">Không có người tham gia phù hợp.</p>
      )}
      {result.rows.total > 0 && <Pagination page={result.rows} noun="người tham gia" />}
      {open && (
        <ActionDialog
          title="Cấp chứng nhận cho sự kiện"
          intent="issueCertificates"
          submit="Xác nhận cấp"
          close={() => setOpen(false)}
          onSuccess={(text) => setMessage(text ?? "")}
        >
          {() => (
            <p>
              Cấp chứng nhận cho tất cả người đủ điều kiện chưa được cấp trong sự kiện, kể cả người
              ngoài bộ lọc đang xem.
            </p>
          )}
        </ActionDialog>
      )}
    </section>
  );
}
