import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Form, Link, useNavigate, useNavigation, useSearchParams } from "react-router";
import { displayDate } from "../../management/contracts";
import { registrationStatuses } from "../../registration/contracts";
import {
  reportQuery,
  reportStatuses,
  type Kpis,
  type Option,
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
type DrillStatus = "total" | (typeof reportStatuses)[number];
// Labels of the dashboard (table headers, drill-down title). `total` is every status except
// Cancelled (report-spec.md mục 3), shown as "Đăng ký thực tế"; a Confirmed row has a seat
// but has not been checked in yet.
const labelFor = (status: DrillStatus) =>
  status === "total"
    ? "Đăng ký thực tế"
    : status === "Confirmed"
      ? "Chưa điểm danh"
      : registrationStatuses[status];
const number = new Intl.NumberFormat("vi-VN");
const percent = new Intl.NumberFormat("vi-VN", { style: "percent", maximumFractionDigits: 2 });
const rating = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 2 });
// Rates are 0–1 from the API; a 0 denominator gives `null`, shown as "–" (FR-AD-08 2a).
const showRate = (value: number | null) => (value === null ? "–" : percent.format(value));
const showRating = (value: number | null) => (value === null ? "–" : rating.format(value));
const showCount = (value: number | null) => (value === null ? "–" : number.format(value));
const sumOf = (groups: ReportGroup[], status: (typeof reportStatuses)[number]) =>
  groups.reduce((sum, group) => sum + group[status], 0);

// Summary block (chốt với chủ dự án 15/12): two cards. "Lượt đăng ký" splits all /
// cancelled / actual registrations, then breaks the actual ones (N − X, report-spec.md mục 3)
// into attended, absent, waitlisted and, while some session is not finalised, not checked in,
// so the second row adds up to "Đăng ký thực tế". Rates, fill rate and per-group numbers stay
// in the table. Counts the `kpis` of #53 lacks are summed from the rows: each session belongs
// to exactly one group, so the rows add up to the whole scope (report-spec.md mục 4.1).
type Cell = [label: string, value: string];
function registrationRows(kpis: Kpis, groups: ReportGroup[]): Cell[][] {
  const cancelled = sumOf(groups, "Cancelled");
  const notCheckedIn = sumOf(groups, "Confirmed");
  return [
    [
      ["Tổng số đăng ký", number.format(kpis.totalRegistrations + cancelled)],
      ["Đã hủy", number.format(cancelled)],
      ["Đăng ký thực tế", number.format(kpis.totalRegistrations)],
    ],
    [
      ["Có mặt", number.format(sumOf(groups, "Attended"))],
      ["Vắng", number.format(kpis.absent)],
      ["Đang chờ", number.format(kpis.waitlisted)],
      ...(notCheckedIn > 0 ? [["Chưa điểm danh", number.format(notCheckedIn)] satisfies Cell] : []),
    ],
  ];
}
const outcomeCells = (kpis: Kpis): Cell[] => [
  ["Điểm đánh giá trung bình", showRating(kpis.averageRating)],
  ["Chứng nhận đã cấp", number.format(kpis.certificatesIssued)],
];
function KpiCells({ cells }: { cells: Cell[] }) {
  return (
    <dl className="rp-kpi-cells" data-cols={cells.length}>
      {cells.map(([label, value]) => (
        <div className="rp-kpi-cell" key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
// Clickable count columns of the table, in display order (report-spec.md mục 4.3).
const countColumns: DrillStatus[] = [
  "Cancelled",
  "total",
  "Confirmed",
  "Attended",
  "Absent",
  "Waitlisted",
];
// Non-drillable columns of each row (report-spec.md mục 4.1).
const rowMetrics: [label: string, value: (group: ReportGroup) => string][] = [
  ["Tỷ lệ có mặt", (group) => showRate(group.attendanceRate)],
  ["Tỷ lệ lấp đầy", (group) => showRate(group.fillRate)],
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
  // "Chưa điểm danh" only matters while some session in range is not finalised yet.
  const columns = countColumns.filter(
    (status) => status !== "Confirmed" || displayed?.groups.some((group) => group.Confirmed > 0),
  );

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
  function drill(group: number, status: DrillStatus) {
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
          <div className="rp-kpis">
            <section className="mg-card rp-kpi-card" aria-labelledby="rp-kpi-registrations">
              <h2 id="rp-kpi-registrations">Lượt đăng ký</h2>
              {registrationRows(displayed.kpis, displayed.groups).map((cells) => (
                <KpiCells key={cells[0][0]} cells={cells} />
              ))}
            </section>
            <section className="mg-card rp-kpi-card" aria-labelledby="rp-kpi-outcomes">
              <h2 id="rp-kpi-outcomes">Đánh giá và chứng nhận</h2>
              <div className="rp-kpi-side">
                {outcomeCells(displayed.kpis).map((cell) => (
                  <KpiCells key={cell[0]} cells={[cell]} />
                ))}
              </div>
            </section>
          </div>
          <div className="mg-table rp-table" role="region" tabIndex={0} aria-label="Bảng tổng hợp">
            <table>
              <thead>
                <tr>
                  <th scope="col">Nhóm</th>
                  <th scope="col">Tổng số đăng ký</th>
                  {columns.map((status) => (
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
                      <td>{number.format(group.total + group.Cancelled)}</td>
                      {columns.map((status) => (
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
                    <td colSpan={columns.length + rowMetrics.length + 2}>Không có dữ liệu.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <Charts report={displayed} onDrill={drill} disabled={busy || !report} />
        </>
      )}
      {(detail || detailError) && (
        <DetailDialog detail={detail} error={detailError} close={close} />
      )}
    </section>
  );
}

function Charts({
  report,
  onDrill,
  disabled,
}: {
  report: Report;
  onDrill: (group: number, status: DrillStatus) => void;
  disabled: boolean;
}) {
  return (
    <div className="rp-charts">
      <section className="mg-card rp-stack rp-status-card">
        <h2>Lượt theo trạng thái</h2>
        <StatusChart groups={report.groups} onDrill={onDrill} disabled={disabled} />
      </section>
      <section className="mg-card rp-stack">
        <h2>Đăng ký mới theo ngày</h2>
        <TrendChart trend={report.trend} />
      </section>
    </div>
  );
}

// ---- Lượt theo trạng thái ----
// Horizontal stacked bars, one row per group, all rows on one scale (report-spec.md mục 4.1).
// The bar includes Cancelled, which `total` leaves out, so the row total is the sum of the 5 statuses.
function StatusChart({
  groups,
  onDrill,
  disabled,
}: {
  groups: ReportGroup[];
  onDrill: (group: number, status: DrillStatus) => void;
  disabled: boolean;
}) {
  if (!groups.length) return <p>Không có dữ liệu.</p>;
  const rowTotal = (group: ReportGroup) =>
    reportStatuses.reduce((sum, status) => sum + group[status], 0);
  const max = Math.max(1, ...groups.map(rowTotal));
  const step = niceStep(max);
  const axisMax = Math.ceil(max / step) * step;
  const ticks: number[] = [];
  for (let v = 0; v <= axisMax; v += step) ticks.push(v);
  const pct = (v: number) => (v / axisMax) * 100;

  return (
    <>
      <ul className="rp-legend">
        {reportStatuses.map((status) => (
          <li key={status}>
            <i className={"rp-color rp-" + status} aria-hidden="true" />
            {registrationStatuses[status]}{" "}
            <strong>{number.format(groups.reduce((sum, group) => sum + group[status], 0))}</strong>
          </li>
        ))}
      </ul>
      <div className="rp-hbars" role="group" aria-label="Biểu đồ cột chồng số lượt theo trạng thái">
        {groups.map((group) => {
          const total = rowTotal(group);
          let offset = 0;
          return (
            <div className="rp-hbar-row" key={group.id}>
              <span className="rp-hbar-name" title={group.label}>
                {group.label}
              </span>
              <div className="rp-hbar-track">
                {ticks.slice(1).map((v) => (
                  <i
                    key={v}
                    className="rp-hbar-grid"
                    style={{ left: pct(v) + "%" }}
                    aria-hidden="true"
                  />
                ))}
                {reportStatuses.map((status) => {
                  const value = group[status];
                  if (!value) return null;
                  const left = offset;
                  offset += pct(value);
                  const label = registrationStatuses[status];
                  const share = percent.format(value / Math.max(1, total));
                  // Keep the tooltip inside the card near both ends of the axis.
                  const align = left < 15 ? "start" : offset > 85 ? "end" : "center";
                  return (
                    <button
                      key={status}
                      type="button"
                      className={"rp-hbar-seg rp-" + status}
                      style={{ width: pct(value) + "%" }}
                      disabled={disabled}
                      onClick={() => onDrill(group.id, status)}
                      aria-label={`${group.label}, ${label}, ${value} lượt, ${share}`}
                    >
                      {pct(value) >= 8 && (
                        <span className="rp-hbar-value" aria-hidden="true">
                          {number.format(value)}
                        </span>
                      )}
                      <span className={"rp-hbar-tip rp-tip-" + align} aria-hidden="true">
                        <span>{group.label}</span>
                        <strong>
                          {label}: {number.format(value)} lượt · {share}
                        </strong>
                        {!disabled && <span>Bấm để xem danh sách</span>}
                      </span>
                    </button>
                  );
                })}
              </div>
              <span className="rp-hbar-total">{number.format(total)}</span>
            </div>
          );
        })}
        <div className="rp-hbar-row rp-hbar-axis" aria-hidden="true">
          <span />
          <div className="rp-hbar-ticks">
            {ticks.map((v) => (
              <span key={v} style={{ left: pct(v) + "%" }}>
                {number.format(v)}
              </span>
            ))}
          </div>
          <span className="rp-hbar-total">Tổng</span>
        </div>
      </div>
    </>
  );
}

// ---- Đăng ký mới theo ngày ----
const DAY_MS = 86_400_000;
const weekdays = ["Chủ nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"];
const TH = 260;
const tm = { l: 44, r: 16, t: 14, b: 36 };
const tph = TH - tm.t - tm.b;

// `day` is a "YYYY-MM-DD" calendar day (giờ VN); parse it as UTC so no timezone shift happens.
const dayIndex = (day: string) => {
  const [y, m, d] = day.split("-").map(Number);
  return Date.UTC(y, m - 1, d) / DAY_MS;
};
const fromIndex = (index: number) => new Date(index * DAY_MS);
const pad = (n: number) => String(n).padStart(2, "0");
const shortDay = (date: Date) => pad(date.getUTCDate()) + "/" + pad(date.getUTCMonth() + 1);
const fullDay = (date: Date) => shortDay(date) + "/" + date.getUTCFullYear();
const longDay = (date: Date) => weekdays[date.getUTCDay()] + ", " + fullDay(date);

// The API only returns days that have registrations; days in between count as 0.
function fillDays(trend: Report["trend"]) {
  if (!trend.length) return [];
  const totals = new Map<number, number>();
  for (const point of trend) {
    const index = dayIndex(point.day);
    totals.set(index, (totals.get(index) ?? 0) + point.total);
  }
  const indexes = [...totals.keys()];
  const first = Math.min(...indexes);
  const last = Math.max(...indexes);
  const days: { date: Date; total: number }[] = [];
  for (let index = first; index <= last; index++)
    days.push({ date: fromIndex(index), total: totals.get(index) ?? 0 });
  return days;
}

function niceStep(max: number) {
  const raw = max / 5;
  const power = 10 ** Math.floor(Math.log10(Math.max(raw, 1)));
  const step = [1, 2, 5, 10].map((f) => f * power).find((s) => s >= raw) ?? 10 * power;
  return Math.max(1, step);
}

function TrendChart({ trend }: { trend: Report["trend"] }) {
  const [active, setActive] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  // The SVG is drawn at its real pixel width so axis text keeps its size in narrow cards.
  const [TW, setTW] = useState(640);
  const hasData = trend.length > 0;
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => {
      const width = Math.round(entry.contentRect.width);
      if (width > 0) setTW(Math.max(280, width));
    });
    observer.observe(svg);
    return () => observer.disconnect();
  }, [hasData]);
  const days = fillDays(trend);
  if (!days.length) return <p>Không có dữ liệu.</p>;

  const total = days.reduce((sum, day) => sum + day.total, 0);
  const peak = days.reduce((best, day) => (day.total > best.total ? day : best));
  const max = Math.max(1, peak.total);
  const step = niceStep(max);
  const yMax = Math.ceil(max / step) * step;
  const yTicks: number[] = [];
  for (let v = 0; v <= yMax; v += step) yTicks.push(v);

  const tpw = TW - tm.l - tm.r;
  const x = (i: number) => tm.l + (days.length < 2 ? tpw / 2 : (i * tpw) / (days.length - 1));
  const y = (v: number) => tm.t + tph - (v / yMax) * tph;
  const every = Math.max(1, Math.ceil(days.length / Math.max(2, Math.floor(tpw / 64))));
  const xTicks = days
    .map((_, i) => i)
    .filter((i) => i % every === 0 || (i === days.length - 1 && i % every > every / 2));
  const line = days.map((day, i) => x(i) + "," + y(day.total)).join(" ");
  const area = `${x(0)},${y(0)} ${line} ${x(days.length - 1)},${y(0)}`;
  const showDots = days.length <= 60;

  function pick(clientX: number) {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect?.width) return;
    const px = ((clientX - rect.left) * TW) / rect.width;
    const i = Math.round(((px - tm.l) / tpw) * (days.length - 1));
    setActive(Math.max(0, Math.min(days.length - 1, i)));
  }
  function onKey(e: KeyboardEvent<SVGSVGElement>) {
    const moves: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1 };
    if (e.key === "Home") setActive(0);
    else if (e.key === "End") setActive(days.length - 1);
    else if (e.key in moves)
      setActive((current) =>
        Math.max(
          0,
          Math.min(
            days.length - 1,
            (current ?? (moves[e.key] > 0 ? -1 : days.length)) + moves[e.key],
          ),
        ),
      );
    else return;
    e.preventDefault();
  }
  const current = active !== null && active < days.length ? days[active] : null;

  return (
    <>
      <p className="rp-trend-range">
        {fullDay(days[0].date)} – {fullDay(days[days.length - 1].date)}
      </p>
      <dl className="rp-trend-stats">
        <div>
          <dt>Tổng lượt</dt>
          <dd>{number.format(total)}</dd>
        </div>
        <div>
          <dt>Ngày cao nhất</dt>
          <dd>
            {number.format(peak.total)} lượt <small>{shortDay(peak.date)}</small>
          </dd>
        </div>
        <div>
          <dt>Trung bình / ngày</dt>
          <dd>{rating.format(total / days.length)}</dd>
        </div>
      </dl>
      <div className="rp-trend-chart">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${TW} ${TH}`}
          role="img"
          aria-label={`Biểu đồ lượt đăng ký mới theo ngày, ${days.length} ngày, tổng ${total} lượt. Dùng phím mũi tên để xem từng ngày.`}
          tabIndex={0}
          onKeyDown={onKey}
          onBlur={() => setActive(null)}
          onMouseMove={(e) => pick(e.clientX)}
          onMouseLeave={() => setActive(null)}
          onTouchStart={(e) => pick(e.touches[0].clientX)}
          onTouchMove={(e) => pick(e.touches[0].clientX)}
        >
          {yTicks.map((v) => (
            <g key={v}>
              <line
                className={v === 0 ? "rp-trend-baseline" : "rp-trend-grid"}
                x1={tm.l}
                x2={TW - tm.r}
                y1={y(v)}
                y2={y(v)}
              />
              <text className="rp-trend-tick" x={tm.l - 8} y={y(v) + 4} textAnchor="end">
                {number.format(v)}
              </text>
            </g>
          ))}
          <text
            className="rp-trend-tick"
            x={12}
            y={tm.t + tph / 2}
            textAnchor="middle"
            transform={`rotate(-90 12 ${tm.t + tph / 2})`}
          >
            Số lượt
          </text>
          {xTicks.map((i) => (
            <g key={i}>
              <line
                className="rp-trend-baseline"
                x1={x(i)}
                x2={x(i)}
                y1={tm.t + tph}
                y2={tm.t + tph + 4}
              />
              <text className="rp-trend-tick" x={x(i)} y={tm.t + tph + 18} textAnchor="middle">
                {shortDay(days[i].date)}
              </text>
            </g>
          ))}
          <polygon className="rp-trend-area" points={area} />
          <polyline className="rp-trend-line" points={line} />
          {showDots &&
            days.map((day, i) => (
              <circle key={i} className="rp-trend-dot" cx={x(i)} cy={y(day.total)} r={2.5} />
            ))}
          {current && active !== null && (
            <>
              <line
                className="rp-trend-guide"
                x1={x(active)}
                x2={x(active)}
                y1={tm.t}
                y2={tm.t + tph}
              />
              <circle className="rp-trend-active" cx={x(active)} cy={y(current.total)} r={5} />
            </>
          )}
        </svg>
        {current && active !== null && (
          <div
            className="rp-trend-tooltip"
            aria-live="polite"
            style={{
              left: `clamp(70px, ${(x(active) / TW) * 100}%, calc(100% - 70px))`,
              top: (y(current.total) / TH) * 100 + "%",
            }}
          >
            <span>{longDay(current.date)}</span>
            <strong>{number.format(current.total)} lượt đăng ký</strong>
          </div>
        )}
      </div>
      <table className="rp-sr-only">
        <caption>Lượt đăng ký mới theo ngày</caption>
        <thead>
          <tr>
            <th scope="col">Ngày</th>
            <th scope="col">Số lượt</th>
          </tr>
        </thead>
        <tbody>
          {days.map((day) => (
            <tr key={day.date.getTime()}>
              <td>{longDay(day.date)}</td>
              <td>{day.total}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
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
