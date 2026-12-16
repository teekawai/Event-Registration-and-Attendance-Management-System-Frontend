# FR-ST-04: Đánh dấu vắng

- **Actor:** Staff
- **Tiền điều kiện:** 
  - Phiên thuộc sự kiện Staff được gán.
  - Phiên đã kết thúc (sau `endAt`).
- **Quy tắc liên quan:** [BR-29](../01-business-rules.md)
- **Quyền:** Staff own (sự kiện được gán qua `event_staff`). Xem [ma trận quyền](../00-overview.md#7-ma-trận-phân-quyền-đề-xuất).

## Luồng chính
1. Staff bấm "Chốt điểm danh" và xác nhận.
2. BE chuyển mọi lượt `Confirmed` của phiên sang `Absent`, ghi lịch sử từng lượt.
3. FE hiện "Đã đánh dấu vắng N người" và cập nhật số đếm.

## Luồng thay thế / lỗi
- 1a. Phiên chưa kết thúc → `422 INVALID_STATE`; nút bị disable trên FE.
- 1b. Bấm lại lần 2 → `markedAbsent = 0`, không lỗi.
- 1c. Nếu Staff không chốt, khi Organiser chuyển sự kiện sang `Completed` các lượt `Confirmed` còn lại tự thành `Absent` (BR-29, FR-OR-02).

## Dữ liệu
Không có dữ liệu nhập.

## Giao diện (web)
- Nút "Chốt điểm danh" trên `/staff/sessions/:id`, chỉ bật sau giờ kết thúc.

## API
Số `#` là số endpoint trong [`api-contract.md`](../../api-contract.md).
- #42 `POST /sessions/{sessionId}/attendance/finalize`

#42 `POST /sessions/12/attendance/finalize` (Staff được gán), không có body. `200 OK`:
```json
{ "markedAbsent": 7 }
```
Phiên chưa kết thúc (1a): `422 INVALID_STATE`. Sự kiện đã `Completed` (BR-30, điểm danh đã khóa): `422 INVALID_STATE`. Không phải Staff của sự kiện: `403`.

## Tiêu chí chấp nhận
- [ ] Given 90 `Attended` và 7 `Confirmed`, When chốt, Then `markedAbsent = 7`
- [ ] Given đã chốt, When chốt lại, Then `markedAbsent = 0`
