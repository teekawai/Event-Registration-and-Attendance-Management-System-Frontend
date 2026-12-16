import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Form, Link, useNavigate, useNavigation, useSearchParams } from "react-router";
import common from "../../i18n/messages/common";
import reports from "../../i18n/messages/reports";
import { useLang } from "../../i18n/useT";
import { displayDate } from "../../management/contracts";
import { registrationStatusLabels } from "../../registration/contracts";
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
import { reportFormats } from "../../reports/format";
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
// Texts and number formats of the current language, shared by the pieces of the dashboard.
function useTx() {
  const lang = useLang();
  const f = reportFormats(lang);
  return {
    lang,
    t: reports[lang],
    c: common[lang],
    status: registrationStatusLabels[lang],
    f,
    // Rates are 0–1 from the API; a 0 denominator gives `null`, shown as "–" (FR-AD-08 2a).
    showRate: (value: number | null) => (value === null ? "–" : f.percent.format(value)),
    showRating: (value: number | null) => (value === null ? "–" : f.rating.format(value)),
    showCount: (value: number | null) => (value === null ? "–" : f.number.format(value)),
  };
}
type Tx = ReturnType<typeof useTx>;
// Labels of the dashboard (table headers, drill-down title). `total` is every status except
// Cancelled (report-spec.md mục 3), shown as "Đăng ký thực tế"; a Confirmed row has a seat
// but has not been checked in yet.
const labelFor = (status: DrillStatus, { t, status: labels }: Tx) =>
  status === "total"
    ? t.actualRegistrations
    : status === "Confirmed"
      ? t.notCheckedIn
      : labels[status];
const sumOf = (groups: ReportGroup[], status: (typeof reportStatuses)[number]) =>
  groups.reduce((sum, group) => sum + group[status], 0);

// Summary block (chốt với chủ dự án 15/12): two cards. "Lượt đăng ký" splits all /
// cancelled / actual registrations, then breaks the actual ones (N − X, report-spec.md mục 3)
// into attended, absent, waitlisted and, while some session is not finalised, not checked in,
// so the second row adds up to "Đăng ký thực tế". Rates, fill rate and per-group numbers stay
// in the table. Counts the `kpis` of #53 lacks are summed from the rows: each session belongs
// to exactly one group, so the rows add up to the whole scope (report-spec.md mục 4.1).
type Cell = [label: string, value: string];
function registrationRows(kpis: Kpis, groups: ReportGroup[], { t, status, f }: Tx): Cell[][] {
  const cancelled = sumOf(groups, "Cancelled");
  const notCheckedIn = sumOf(groups, "Confirmed");
  return [
    [
      [t.totalRegistrations, f.number.format(kpis.totalRegistrations + cancelled)],
      [status.Cancelled, f.number.format(cancelled)],
      [t.actualRegistrations, f.number.format(kpis.totalRegistrations)],
    ],
    [
      [status.Attended, f.number.format(sumOf(groups, "Attended"))],
      [status.Absent, f.number.format(kpis.absent)],
      [status.Waitlisted, f.number.format(kpis.waitlisted)],
      ...(notCheckedIn > 0 ? [[t.notCheckedIn, f.number.format(notCheckedIn)] satisfies Cell] : []),
    ],
  ];
}
const outcomeCells = (kpis: Kpis, { t, f, showRating }: Tx): Cell[] => [
  [t.averageRating, showRating(kpis.averageRating)],
  [t.certificatesIssued, f.number.format(kpis.certificatesIssued)],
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
const rowMetrics = ({
  t,
  showRate,
  showCount,
}: Tx): [label: string, value: (group: ReportGroup) => string][] => [
  [t.attendanceRate, (group) => showRate(group.attendanceRate)],
  [t.fillRate, (group) => showRate(group.fillRate)],
  [t.certificatesIssued, (group) => showCount(group.certificatesIssued)],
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
  const tx = useTx();
  const { t, c } = tx;
  const metrics = rowMetrics(tx);
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const busy = useNavigation().state !== "idle";
  const [dateError, setDateError] = useState("");
  const fromRef = useRef<HTMLInputElement>(null);
  const { filter, report, detail, detailError, error } = screen;
  const [lastReport, setLastReport] = useState(report);
  if (report && report !== lastReport) setLastReport(report);
  const displayed = report ?? lastReport;
  // "Not checked in" only matters while some session in range is not finalised yet.
  const columns = countColumns.filter(
    (status) => status !== "Confirmed" || displayed?.groups.some((group) => group.Confirmed > 0),
  );

  function apply(e: FormEvent<HTMLFormElement>) {
    const form = new FormData(e.currentTarget);
    const from = String(form.get("from") ?? "");
    const to = String(form.get("to") ?? "");
    if (from && to && from > to) {
      e.preventDefault();
      setDateError(t.dateRangeError);
      fromRef.current?.focus();
    } else setDateError("");
  }
  const active = filter ? reportQuery(filter) : null;
  const exports = active
    ? ["csv", "xml"].map((format) => {
        const query = new URLSearchParams(active);
        query.set("format", format);
        return {
          label: t.exportLabel(format.toUpperCase()),
          href: "/report-files/summary?" + query,
        };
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
          {event ? <h2>{t.eventHeading}</h2> : <h1>{t.systemHeading}</h1>}
          <p>
            {event ? event.name + " · " : ""}
            {t.scopeNote}
          </p>
        </div>
        {!!exports.length && (
          <DownloadButtons links={exports} disabled={busy || !report} errorText={t.exportError} />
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
          <span>{t.fromDate}</span>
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
          <span>{t.toDate}</span>
          <input
            name="to"
            type="date"
            defaultValue={filter?.to ?? params.get("to") ?? ""}
            required
          />
        </label>
        <label>
          <span>{event ? t.sessionLabel : t.categoryLabel}</span>
          <select
            name={event ? "sessionId" : "categoryId"}
            defaultValue={(event ? filter?.sessionId : filter?.categoryId) ?? ""}
          >
            <option value="">{event ? t.allSessions : t.allCategories}</option>
            {options.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>{t.groupByLabel}</span>
          <select name="groupBy" defaultValue={filter?.groupBy ?? (event ? "session" : "category")}>
            <option value="category">{t.groupBy.category}</option>
            <option value="event">{t.groupBy.event}</option>
            <option value="session">{t.groupBy.session}</option>
          </select>
        </label>
        <button className="mg-btn mg-primary" type="submit" disabled={busy}>
          {busy ? t.loading : t.apply}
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
            {c.retry}
          </Link>
        </div>
      )}
      {displayed && (
        <>
          <div className="rp-kpis">
            <section className="mg-card rp-kpi-card" aria-labelledby="rp-kpi-registrations">
              <h2 id="rp-kpi-registrations">{t.registrationsCard}</h2>
              {registrationRows(displayed.kpis, displayed.groups, tx).map((cells) => (
                <KpiCells key={cells[0][0]} cells={cells} />
              ))}
            </section>
            <section className="mg-card rp-kpi-card" aria-labelledby="rp-kpi-outcomes">
              <h2 id="rp-kpi-outcomes">{t.outcomesCard}</h2>
              <div className="rp-kpi-side">
                {outcomeCells(displayed.kpis, tx).map((cell) => (
                  <KpiCells key={cell[0]} cells={[cell]} />
                ))}
              </div>
            </section>
          </div>
          <div className="mg-table rp-table" role="region" tabIndex={0} aria-label={t.summaryTable}>
            <table>
              <thead>
                <tr>
                  <th scope="col">{t.colGroup}</th>
                  <th scope="col">{t.totalRegistrations}</th>
                  {columns.map((status) => (
                    <th scope="col" key={status}>
                      {labelFor(status, tx)}
                    </th>
                  ))}
                  {metrics.map(([label]) => (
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
                      <td>{tx.f.number.format(group.total + group.Cancelled)}</td>
                      {columns.map((status) => (
                        <td key={status}>
                          <button
                            type="button"
                            className="mg-link"
                            disabled={busy || !report || group[status] === 0}
                            onClick={() => drill(group.id, status)}
                            aria-label={t.drillLabel(
                              group.label,
                              labelFor(status, tx),
                              group[status],
                            )}
                          >
                            {tx.f.number.format(group[status])}
                          </button>
                        </td>
                      ))}
                      {metrics.map(([label, value]) => (
                        <td key={label}>{value(group)}</td>
                      ))}
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={columns.length + metrics.length + 2}>{c.noData}</td>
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
  const { t } = useTx();
  return (
    <div className="rp-charts">
      <section className="mg-card rp-stack rp-status-card">
        <h2>{t.statusChartTitle}</h2>
        <StatusChart groups={report.groups} onDrill={onDrill} disabled={disabled} />
      </section>
      <section className="mg-card rp-stack">
        <h2>{t.trendTitle}</h2>
        <TrendChart trend={report.trend} />
      </section>
    </div>
  );
}

// ---- Registrations by status ----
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
  const { t, c, status: statusLabel, f } = useTx();
  if (!groups.length) return <p>{c.noData}</p>;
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
            {statusLabel[status]}{" "}
            <strong>
              {f.number.format(groups.reduce((sum, group) => sum + group[status], 0))}
            </strong>
          </li>
        ))}
      </ul>
      <div className="rp-hbars" role="group" aria-label={t.stackedChartLabel}>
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
                  const label = statusLabel[status];
                  const share = f.percent.format(value / Math.max(1, total));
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
                      aria-label={t.segmentLabel(group.label, label, value, share)}
                    >
                      {pct(value) >= 8 && (
                        <span className="rp-hbar-value" aria-hidden="true">
                          {f.number.format(value)}
                        </span>
                      )}
                      <span className={"rp-hbar-tip rp-tip-" + align} aria-hidden="true">
                        <span>{group.label}</span>
                        <strong>
                          {label}: {t.times(value, f.number.format(value))} · {share}
                        </strong>
                        {!disabled && <span>{t.tipHint}</span>}
                      </span>
                    </button>
                  );
                })}
              </div>
              <span className="rp-hbar-total">{f.number.format(total)}</span>
            </div>
          );
        })}
        <div className="rp-hbar-row rp-hbar-axis" aria-hidden="true">
          <span />
          <div className="rp-hbar-ticks">
            {ticks.map((v) => (
              <span key={v} style={{ left: pct(v) + "%" }}>
                {f.number.format(v)}
              </span>
            ))}
          </div>
          <span className="rp-hbar-total">{t.axisTotal}</span>
        </div>
      </div>
    </>
  );
}

// ---- New registrations per day ----
const DAY_MS = 86_400_000;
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
const longDay = (date: Date, weekdays: readonly string[]) =>
  weekdays[date.getUTCDay()] + ", " + fullDay(date);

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
  const { t, c, f } = useTx();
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
  if (!days.length) return <p>{c.noData}</p>;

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
          <dt>{t.trendTotal}</dt>
          <dd>{f.number.format(total)}</dd>
        </div>
        <div>
          <dt>{t.trendPeak}</dt>
          <dd>
            {t.times(peak.total, f.number.format(peak.total))} <small>{shortDay(peak.date)}</small>
          </dd>
        </div>
        <div>
          <dt>{t.trendAverage}</dt>
          <dd>{f.rating.format(total / days.length)}</dd>
        </div>
      </dl>
      <div className="rp-trend-chart">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${TW} ${TH}`}
          role="img"
          aria-label={t.trendChartLabel(days.length, total)}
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
                {f.number.format(v)}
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
            {t.trendYAxis}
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
            <span>{longDay(current.date, t.weekdays)}</span>
            <strong>{t.registrationTimes(current.total, f.number.format(current.total))}</strong>
          </div>
        )}
      </div>
      {/* A table is never smaller than its rows, so the wrapper hides it (else ~25 px a day of page length). */}
      <div className="rp-sr-only">
        <table>
          <caption>{t.trendCaption}</caption>
          <thead>
            <tr>
              <th scope="col">{t.trendColDay}</th>
              <th scope="col">{t.trendColCount}</th>
            </tr>
          </thead>
          <tbody>
            {days.map((day) => (
              <tr key={day.date.getTime()}>
                <td>{longDay(day.date, t.weekdays)}</td>
                <td>{day.total}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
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
  const tx = useTx();
  const { t, c } = tx;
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
        {detail ? detail.group.label + " · " + labelFor(detail.status, tx) : t.detailTitle}
      </h2>
      {error && (
        <p className="mg-error" role="alert">
          {error}
        </p>
      )}
      {detail && (
        <>
          <p>{t.detailCount(detail.page.total)}</p>
          <div className="mg-table rp-table" role="region" tabIndex={0} aria-label={t.detailRegion}>
            <table>
              <thead>
                <tr>
                  <th>{t.colCode}</th>
                  <th>{t.colRegistrant}</th>
                  <th>{t.colTime}</th>
                  <th>{t.colStatus}</th>
                </tr>
              </thead>
              <tbody>
                {detail.page.items.map((item) => (
                  <tr key={item.id}>
                    <td>{item.code}</td>
                    <td>{item.fullName}</td>
                    <td>{displayDate(item.registeredAt)}</td>
                    <td>{tx.status[item.status]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <nav className="mg-row-actions rp-pagination" aria-label={t.detailPagination}>
            {detail.page.page > 1 && (
              <Link preventScrollReset to={detailPage(detail.page.page - 1)}>
                {t.previousPage}
              </Link>
            )}
            <span>{c.pageN(detail.page.page)}</span>
            {detail.page.page * detail.page.pageSize < detail.page.total && (
              <Link preventScrollReset to={detailPage(detail.page.page + 1)}>
                {t.nextPage}
              </Link>
            )}
          </nav>
        </>
      )}
      <div className="mg-dialog-actions">
        {error && (
          <Link to={"?" + params} reloadDocument className="mg-btn">
            {c.retry}
          </Link>
        )}
        <Link to={href} className="mg-btn mg-primary" preventScrollReset>
          {t.close}
        </Link>
      </div>
    </dialog>
  );
}
