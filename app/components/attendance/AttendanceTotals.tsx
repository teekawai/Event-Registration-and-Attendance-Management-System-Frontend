import type { AttendanceSummary } from "../../attendance/contracts";

const percent = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 2 });

export default function AttendanceTotals({
  summary,
  compact,
}: {
  summary: AttendanceSummary;
  compact?: boolean;
}) {
  const counts = [
    ["Có mặt", summary.attended, "Attended"],
    ["Vắng", summary.absent, "Absent"],
    ["Chưa điểm danh", summary.confirmed, "Confirmed"],
    ...(compact
      ? []
      : [
          ["Sức chứa", summary.capacity, ""],
          ["Đang chờ", summary.waitlisted, "Waitlisted"],
          ["Đã hủy", summary.cancelled, "Cancelled"],
          [
            "Tỷ lệ có mặt",
            summary.attendanceRate === null ? "–" : percent.format(summary.attendanceRate) + "%",
            "",
          ],
        ]),
  ];
  return (
    <dl className={"at-totals" + (compact ? " at-compact" : "")} aria-label="Tổng hợp điểm danh">
      {counts.map(([label, value, status]) => (
        <div key={label} className={"at-stat at-" + status}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
