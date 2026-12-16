import type { AttendanceCounts, AttendanceSummary } from "../../attendance/contracts";
import { numberLocale } from "../../i18n/lang";
import attendance from "../../i18n/messages/attendance";
import { useLang } from "../../i18n/useT";
import { registrationStatusLabels } from "../../registration/contracts";

export default function AttendanceTotals(
  props:
    { summary: AttendanceSummary; compact?: false } | { summary: AttendanceCounts; compact: true },
) {
  const { summary } = props;
  const lang = useLang();
  const t = attendance[lang];
  const status = registrationStatusLabels[lang];
  const percent = new Intl.NumberFormat(numberLocale(lang), { maximumFractionDigits: 2 });
  const counts = [
    [status.Attended, summary.attended, "Attended"],
    [status.Absent, summary.absent, "Absent"],
    [t.notCheckedIn, summary.confirmed, "Confirmed"],
    ...(props.compact
      ? []
      : [
          [t.capacity, props.summary.capacity, ""],
          [status.Waitlisted, props.summary.waitlisted, "Waitlisted"],
          [status.Cancelled, props.summary.cancelled, "Cancelled"],
          [
            t.attendanceRate,
            props.summary.attendanceRate === null
              ? "–"
              : percent.format(props.summary.attendanceRate) + "%",
            "",
          ],
        ]),
  ];
  return (
    <dl className={"at-totals" + (props.compact ? " at-compact" : "")} aria-label={t.totalsLabel}>
      {counts.map(([label, value, kind]) => (
        <div key={label} className={"at-stat at-" + kind}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
