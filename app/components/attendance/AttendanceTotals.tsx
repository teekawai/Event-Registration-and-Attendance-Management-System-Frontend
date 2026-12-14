import type { AttendanceCounts, AttendanceSummary } from "../../attendance/contracts";

const percent = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 2 });

export default function AttendanceTotals(
  props:
    { summary: AttendanceSummary; compact?: false } | { summary: AttendanceCounts; compact: true },
) {
  const { summary } = props;
  const counts = [
    ["Có mặt", summary.attended, "Attended"],
    ["Vắng", summary.absent, "Absent"],
    ["Chưa điểm danh", summary.confirmed, "Confirmed"],
    ...(props.compact
      ? []
      : [
          ["Sức chứa", props.summary.capacity, ""],
          ["Đang chờ", props.summary.waitlisted, "Waitlisted"],
          ["Đã hủy", props.summary.cancelled, "Cancelled"],
          [
            "Tỷ lệ có mặt",
            props.summary.attendanceRate === null
              ? "–"
              : percent.format(props.summary.attendanceRate) + "%",
            "",
          ],
        ]),
  ];
  return (
    <dl
      className={"at-totals" + (props.compact ? " at-compact" : "")}
      aria-label="Tổng hợp điểm danh"
    >
      {counts.map(([label, value, status]) => (
        <div key={label} className={"at-stat at-" + status}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
