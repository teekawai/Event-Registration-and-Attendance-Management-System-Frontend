import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Form, Link, useNavigate, useNavigation, useSearchParams } from "react-router";
import { displayDate } from "../../management/contracts";
import { registrationStatuses } from "../../registration/contracts";
import {
  reportQuery,
  reportStatuses,
  type Kpis,
  type Option,
  type Rates,
  type Report,
  type ReportDetail,
  type ReportFilter,
  type ReportGroup,
} from "../../reports/contracts";
import DownloadButtons from "./DownloadButtons";
import "../../assets/reports.css";

export type ReportScreen = {
  filter?: ReportFilter;
  report?: Report;
  detail?: ReportDetail;
  detailError?: string;
  error?: string;
};
const statuses = ["total", ...reportStatuses] as const;
const labelFor = (status: (typeof statuses)[number]) =>
  status === "total" ? "Tổng lượt đăng ký" : registrationStatuses[status];
const number = new Intl.NumberFormat("vi-VN");
const percent = new Intl.NumberFormat("vi-VN", { style: "percent", maximumFractionDigits: 2 });
const rating = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 2 });
// Rates are 0–1 from the API; a 0 denominator gives `null`, shown as "–" (FR-AD-08 2a).
const showRate = (value: number | null) => (value === null ? "–" : percent.format(value));
const showRating = (value: number | null) => (value === null ? "–" : rating.format(value));
const showCount = (value: number | null) => (value === null ? "–" : number.format(value));

// The eight KPIs of FR-AD-08 and report-spec.md mục 3.
const kpiCards: [label: string, value: (kpis: Kpis) => string][] = [
  ["Tổng lượt đăng ký", (kpis) => number.format(kpis.totalRegistrations)],
  ["Tỷ lệ có mặt", (kpis) => showRate(kpis.attendanceRate)],
  ["Tỷ lệ hủy", (kpis) => showRate(kpis.cancellationRate)],
  ["Tỷ lệ lấp đầy", (kpis) => showRate(kpis.fillRate)],
  ["Nhu cầu vượt (đang chờ)", (kpis) => number.format(kpis.waitlisted)],
  ["Điểm đánh giá TB", (kpis) => showRating(kpis.averageRating)],
  ["Số vắng mặt", (kpis) => number.format(kpis.absent)],
  ["Chứng nhận đã cấp", (kpis) => number.format(kpis.certificatesIssued)],
];
// Non-drillable columns of each row (report-spec.md mục 4.1, 4.3).
const rowMetrics: [label: string, value: (group: ReportGroup) => string][] = [
  ["Sức chứa", (group) => number.format(group.capacity)],
  ...(
    [
      ["Tỷ lệ có mặt", "attendanceRate"],
      ["Tỷ lệ hủy", "cancellationRate"],
      ["Tỷ lệ lấp đầy", "fillRate"],
    ] as [string, keyof Omit<Rates, "averageRating">][]
  ).map(([label, key]): [string, (group: ReportGroup) => string] => [
    label,
    (group) => showRate(group[key]),
  ]),
  ["Điểm đánh giá TB", (group) => showRating(group.averageRating)],
  ["Chứng nhận đã cấp", (group) => showCount(group.certificatesIssued)],
];

export default function ReportDashboard({
  screen,
  event,
  options,
}: {
  screen: ReportScreen;
  event?: { id: number; name: string };
  options: Option[];
}) {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const busy = useNavigation().state !== "idle";
  const [dateError, setDateError] = useState("");
  const fromRef = useRef<HTMLInputElement>(null);
  const { filter, report, detail, detailError, error } = screen;
  const [lastReport, setLastReport] = useState(report);
  if (report && report !== lastReport) setLastReport(report);
  const displayed = report ?? lastReport;

  function apply(e: FormEvent<HTMLFormElement>) {
    const form = new FormData(e.currentTarget);
    const from = String(form.get("from") ?? "");
    const to = String(form.get("to") ?? "");
    if (from && to && from > to) {
      e.preventDefault();
      setDateError("Ngày bắt đầu phải trước hoặc bằng ngày kết thúc.");
      fromRef.current?.focus();
    } else setDateError("");
  }
  const active = filter ? reportQuery(filter) : null;
  const exports = active
    ? ["csv", "xml"].map((format) => {
        const query = new URLSearchParams(active);
        query.set("format", format);
        return { label: "Xuất " + format.toUpperCase(), href: "/report-files/summary?" + query };
      })
    : [];
  function drill(group: number, status: (typeof statuses)[number]) {
    const next = new URLSearchParams(params);
    next.set("detailGroup", String(group));
    next.set("detailStatus", status);
    next.delete("detailPage");
    void navigate("?" + next, { preventScrollReset: true });
  }
  const close = new URLSearchParams(params);
  for (const key of ["detailGroup", "detailStatus", "detailPage"]) close.delete(key);

  return (
    <section>
      <header className="mg-heading">
        <div>
          {event ? <h2>Thống kê sự kiện</h2> : <h1>Thống kê toàn hệ thống</h1>}
          <p>{event ? event.name + " · " : ""}Tổng hợp theo ngày bắt đầu phiên, giờ Việt Nam.</p>
        </div>
        {!!exports.length && (
          <DownloadButtons
            links={exports}
            disabled={busy || !report}
            errorText="Chưa thể xuất báo cáo."
          />
        )}
      </header>

      <Form
        method="get"
        className="mg-filters rp-filters"
        onSubmit={apply}
        key={[
          filter?.from,
          filter?.to,
          filter?.groupBy,
          filter?.categoryId,
          filter?.sessionId,
        ].join(":")}
      >
        {event && <input type="hidden" name="tab" value="reports" />}
        {params.has("list") && <input type="hidden" name="list" value={params.get("list") ?? ""} />}
        <label>
          <span>Từ ngày</span>
          <input
            ref={fromRef}
            name="from"
            type="date"
            defaultValue={filter?.from ?? params.get("from") ?? ""}
            aria-invalid={!!dateError}
            aria-describedby={dateError ? "rp-date-error" : undefined}
            required
          />
        </label>
        <label>
          <span>Đến ngày</span>
          <input
            name="to"
            type="date"
            defaultValue={filter?.to ?? params.get("to") ?? ""}
            required
          />
        </label>
        <label>
          <span>{event ? "Phiên" : "Loại sự kiện"}</span>
          <select
            name={event ? "sessionId" : "categoryId"}
            defaultValue={(event ? filter?.sessionId : filter?.categoryId) ?? ""}
          >
            <option value="">{event ? "Tất cả phiên" : "Tất cả loại sự kiện"}</option>
            {options.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Nhóm theo</span>
          <select name="groupBy" defaultValue={filter?.groupBy ?? (event ? "session" : "category")}>
            <option value="category">Loại sự kiện</option>
            <option value="event">Sự kiện</option>
            <option value="session">Phiên</option>
          </select>
        </label>
        <button className="mg-btn mg-primary" type="submit" disabled={busy}>
          {busy ? "Đang tải…" : "Áp dụng"}
        </button>
        {dateError && (
          <p className="mg-field-error" role="alert" id="rp-date-error">
            {dateError}
          </p>
        )}
      </Form>

      {error && (
        <div className="mg-error" role="alert">
          <p>{error}</p>
          <Link to={"?" + params} reloadDocument className="mg-link">
            Thử lại
          </Link>
        </div>
      )}
      {displayed && (
        <>
          <dl className="rp-kpis">
            {kpiCards.map(([label, value]) => (
              <div className="mg-card" key={label}>
                <dt>{label}</dt>
                <dd>{value(displayed.kpis)}</dd>
              </div>
            ))}
          </dl>
          <div className="mg-table rp-table" role="region" tabIndex={0} aria-label="Bảng tổng hợp">
            <table>
              <thead>
                <tr>
                  <th scope="col">Nhóm</th>
                  {statuses.map((status) => (
                    <th scope="col" key={status}>
                      {labelFor(status)}
                    </th>
                  ))}
                  {rowMetrics.map(([label]) => (
                    <th scope="col" key={label}>
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                  {displayed.groups.length ? (
                    displayed.groups.map((group) => (
                    <tr key={group.id}>
                      <th scope="row">{group.label}</th>
                      {statuses.map((status) => (
                        <td key={status}>
                          <button
                            type="button"
                            className="mg-link"
                              disabled={busy || !report || group[status] === 0}
                            onClick={() => drill(group.id, status)}
                            aria-label={`${group.label}, ${labelFor(status)}, ${group[status]} lượt`}
                          >
                            {number.format(group[status])}
                          </button>
                        </td>
                      ))}
                      {rowMetrics.map(([label, value]) => (
                        <td key={label}>{value(group)}</td>
                      ))}
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={statuses.length + rowMetrics.length + 1}>Không có dữ liệu.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <Charts report={displayed} />
        </>
      )}
      {(detail || detailError) && (
        <DetailDialog detail={detail} error={detailError} close={close} />
      )}
    </section>
  );
}

function Charts({ report }: { report: Report }) {
  // The stacked bar includes cancelled registrations, which `total` leaves out.
  const max = Math.max(
    1,
    ...report.groups.map((group) =>
      reportStatuses.reduce((sum, status) => sum + group[status], 0),
    ),
  );
  const trendMax = Math.max(1, ...report.trend.map((point) => point.total));
  const start = Date.parse(report.trend[0]?.day ?? "");
  const end = Date.parse(report.trend.at(-1)?.day ?? "");
  const points = report.trend.map((point) => ({
    ...point,
    x: end > start ? ((Date.parse(point.day) - start) / (end - start)) * 100 : 50,
    y: 100 - (point.total / trendMax) * 100,
  }));
  return (
    <div className="rp-charts">
      <section className="mg-card rp-stack">
        <h2>Lượt theo trạng thái</h2>
        {!report.groups.length ? (
          <p>Không có dữ liệu.</p>
        ) : (
          <>
            <ul className="rp-legend">
              {reportStatuses.map((status) => (
                <li key={status}>
                  <i className={"rp-color rp-" + status} aria-hidden="true" />
                  {registrationStatuses[status]}
                </li>
              ))}
            </ul>
            <div className="rp-bars" aria-label="Biểu đồ cột chồng">
              {report.groups.map((group) => (
                <div key={group.id} className="rp-bar-group" tabIndex={0}>
                  <div className="rp-tooltip">
                    {group.label} ·{" "}
                    {reportStatuses
                      .map((status) => registrationStatuses[status] + " " + group[status])
                      .join(" · ")}
                  </div>
                  <div className="rp-bar">
                    {reportStatuses.map((status) => (
                      <span
                        key={status}
                        className={"rp-" + status}
                        style={{ height: (group[status] / max) * 100 + "%" }}
                      />
                    ))}
                  </div>
                  <span className="rp-bar-label" title={group.label}>
                    {group.label}
                  </span>
                </div>
              ))}
            </div>
          </>
        )}
      </section>
      <section className="mg-card rp-stack">
        <h2>Đăng ký mới theo ngày</h2>
        {points.length ? (
          <>
            <div className="rp-trend" aria-hidden="true">
              {points.map((point, index) => {
                const next = points[index + 1];
                const dx = next ? next.x - point.x : 0;
                const dy = next ? (next.y - point.y) / 4 : 0;
                return (
                  <div
                    key={point.day}
                    className="rp-point"
                    style={{ left: point.x + "%", top: point.y + "%" }}
                  >
                    {next && (
                      <span
                        style={{
                          width: Math.hypot(dx, dy) + "cqw",
                          transform: `rotate(${Math.atan2(dy, dx)}rad)`,
                        }}
                      />
                    )}
                  </div>
                );
              })}
            </div>
            <div className="rp-axis">
              <span>{points[0].day}</span>
              <span>Lượt đăng ký</span>
              <span>{points.at(-1)?.day}</span>
            </div>
            <details>
              <summary>Xem dữ liệu theo ngày</summary>
              <ul>
                {points.map((point) => (
                  <li key={point.day}>
                    {point.day} · {number.format(point.total)} lượt
                  </li>
                ))}
              </ul>
            </details>
          </>
        ) : (
          <p>Không có dữ liệu.</p>
        )}
      </section>
    </div>
  );
}

function DetailDialog({
  detail,
  error,
  close,
}: {
  detail?: ReportDetail;
  error?: string;
  close: URLSearchParams;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const navigate = useNavigate();
  const title = useId();
  const [params] = useSearchParams();
  useEffect(() => {
    const dialog = ref.current;
    const trigger = document.activeElement;
    dialog?.showModal();
    return () => {
      dialog?.close();
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus();
    };
  }, []);
  const href = "?" + close;
  const detailPage = (page: number) => {
    const next = new URLSearchParams(params);
    next.set("detailPage", String(page));
    return "?" + next;
  };
  return (
    <dialog
      className="mg-dialog rp-dialog"
      ref={ref}
      aria-labelledby={title}
      onCancel={(e) => {
        e.preventDefault();
        void navigate(href, { preventScrollReset: true });
      }}
    >
      <h2 id={title}>
        {detail ? detail.group.label + " · " + labelFor(detail.status) : "Chi tiết báo cáo"}
      </h2>
      {error && (
        <p className="mg-error" role="alert">
          {error}
        </p>
      )}
      {detail && (
        <>
          <p>{detail.page.total} lượt đăng ký</p>
          <div
            className="mg-table rp-table"
            role="region"
            tabIndex={0}
            aria-label="Các lượt đăng ký"
          >
            <table>
              <thead>
                <tr>
                  <th>Mã</th>
                  <th>Người đăng ký</th>
                  <th>Thời điểm (VN)</th>
                  <th>Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {detail.page.items.map((item) => (
                  <tr key={item.id}>
                    <td>{item.code}</td>
                    <td>{item.fullName}</td>
                    <td>{displayDate(item.registeredAt)}</td>
                    <td>{registrationStatuses[item.status]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <nav className="mg-row-actions rp-pagination" aria-label="Phân trang chi tiết">
            {detail.page.page > 1 && (
              <Link preventScrollReset to={detailPage(detail.page.page - 1)}>
                Trang trước
              </Link>
            )}
            <span>Trang {detail.page.page}</span>
            {detail.page.page * detail.page.pageSize < detail.page.total && (
              <Link preventScrollReset to={detailPage(detail.page.page + 1)}>
                Trang sau
              </Link>
            )}
          </nav>
        </>
      )}
      <div className="mg-dialog-actions">
        {error && (
          <Link to={"?" + params} reloadDocument className="mg-btn">
            Thử lại
          </Link>
        )}
        <Link to={href} className="mg-btn mg-primary" preventScrollReset>
          Đóng
        </Link>
      </div>
    </dialog>
  );
}
