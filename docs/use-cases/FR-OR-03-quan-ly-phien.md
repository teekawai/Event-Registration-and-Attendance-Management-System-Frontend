# FR-OR-03: Quản lý phiên

- **Actor:** Organiser, Admin
- **Tiền điều kiện:** Sự kiện thuộc Organiser này, ở `Draft` hoặc `Published` (BR-17).
- **Quy tắc liên quan:** [BR-17](../01-business-rules.md), [BR-18](../01-business-rules.md), [BR-19](../01-business-rules.md), [BR-20](../01-business-rules.md), [BR-21](../01-business-rules.md), [BR-23](../01-business-rules.md)
- **Quyền:** Organiser own (sự kiện có `organiser_id` = mình), Admin. Xem [ma trận quyền](../00-overview.md#7-ma-trận-phân-quyền).

## Luồng chính
1. Organiser mở tab Phiên, thấy danh sách phiên sắp theo giờ bắt đầu (kèm số đã đăng ký / chờ / còn chỗ).
2. Thêm/sửa: nhập tiêu đề, chọn địa điểm, giờ bắt đầu/kết thúc, sức chứa → lưu.
3. Nếu tăng sức chứa: BE tự đẩy danh sách chờ (BR-23).
4. Xóa: chỉ khi phiên chưa có lượt đăng ký nào.

## Luồng thay thế / lỗi
- 2a. Phiên nằm ngoài khoảng sự kiện, `startAt ≥ endAt`, hoặc `capacity` > sức chứa địa điểm → `400`.
- 2b. Trùng giờ với phiên khác cùng địa điểm → `409 SCHEDULE_CONFLICT` (BR-19).
- 2c. Giảm `capacity` dưới số `Confirmed + Attended` → `422` (BR-20).
- 2d. Sự kiện không ở `Draft`/`Published` → `422 INVALID_STATE`.
- 4a. Phiên đã có lượt đăng ký (kể cả đã hủy) → `409` (BR-21).

## Dữ liệu
| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `title` | string | ✓ |  |
| `venueId` | int | ✓ | Địa điểm chưa xóa |
| `startAt, endAt` | datetime (UTC) | ✓ | Trong khoảng sự kiện (BR-18) |
| `capacity` | int | ✓ | 1 … sức chứa địa điểm (BR-19) |

## Giao diện (web)
- Tab "Phiên" trong `/organiser/events/:id`.

## API
Số `#` là số endpoint trong [`api-contract.md`](../../api-contract.md).
- #23 `GET /events/{eventId}/sessions`
- #24 `POST /events/{eventId}/sessions`
- #25 `PUT /sessions/{id}`
- #26 `DELETE /sessions/{id}`
- #11 `GET /venues`

## Tiêu chí chấp nhận
- [ ] Given phiên A 08:00–10:00 tại Hội trường A, When tạo phiên B 09:00–11:00 cùng hội trường, Then `409 SCHEDULE_CONFLICT`
- [ ] Given phiên A 08:00–10:00, When tạo phiên B 10:00–12:00 cùng hội trường, Then thành công (khoảng nửa mở)
- [ ] Given phiên capacity 2, đủ 2 `Confirmed` và 3 `Waitlisted`, When tăng capacity lên 4, Then 2 người chờ đầu lên `Confirmed`
