# FR-ST-05: Kết quả điểm danh

- **Actor:** Staff (Organiser, Admin, Speaker cũng gọi được API)
- **Tiền điều kiện:** Có quyền với phiên.
- **Quy tắc liên quan:** [BR-04](../01-business-rules.md)
- **Quyền:** Admin, Organiser own, Staff own, Speaker own. Xem [ma trận quyền](../00-overview.md#7-ma-trận-phân-quyền-đề-xuất).

## Luồng chính
1. Không có màn riêng: số liệu hiển thị trong FR-ST-01 và FR-ST-02.
2. Gồm: sức chứa, `Confirmed` (chưa điểm danh), `Attended`, `Absent`, `Waitlisted`, `Cancelled`, tỷ lệ có mặt.

## Luồng thay thế / lỗi
- Mẫu số `attended + absent` = 0 → `attendanceRate = null`, FE hiện "–".

## Dữ liệu
Không có dữ liệu nhập.

## Giao diện (web)
- Thẻ số liệu trên `/staff/sessions` và `/staff/sessions/:id`.

## API
Số `#` là số endpoint trong [`api-contract.md`](../../api-contract.md).
- #43 `GET /sessions/{sessionId}/attendance/summary`

#43 `GET /sessions/12/attendance/summary` (Admin, Organiser chủ sự kiện, Staff của sự kiện, Speaker của phiên). `attendanceRate` = `attended / (attended + absent)`, số thập phân 0–1 làm tròn 4 chữ số (giống KPI "Tỷ lệ có mặt" của báo cáo), `null` khi mẫu số 0.
```json
{ "sessionId": 12, "capacity": 120, "confirmed": 0, "attended": 90, "absent": 7, "waitlisted": 2, "cancelled": 3, "attendanceRate": 0.9278 }
```
Không có quyền với phiên: `403`; phiên không tồn tại: `404`.

## Tiêu chí chấp nhận
- [ ] Given 90 có mặt, 7 vắng, Then `attendanceRate = 0.9278` (0–1, làm tròn 4 chữ số như báo cáo, report-spec mục 3; chốt 10/12)
