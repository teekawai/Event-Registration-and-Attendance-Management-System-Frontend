# FR-OR-03: Quản lý phiên

- **Actor:** Organiser, Admin
- **Tiền điều kiện:** Sự kiện thuộc Organiser này, ở `Draft` hoặc `Published` (BR-17).
- **Quy tắc liên quan:** [BR-17](../01-business-rules.md), [BR-18](../01-business-rules.md), [BR-19](../01-business-rules.md), [BR-20](../01-business-rules.md), [BR-21](../01-business-rules.md), [BR-23](../01-business-rules.md)
- **Quyền:** Organiser own (sự kiện có `organiser_id` = mình), Admin. Xem [ma trận quyền](../00-overview.md#7-ma-trận-phân-quyền-đề-xuất).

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
- 2e. Địa điểm không tồn tại hoặc đã xóa → `404` (Tuấn chốt 10/12, giống FR-AD-06 4a).
- 2f. Đổi `startAt`/`endAt` của phiên đã có lượt `Confirmed`/`Waitlisted`: vẫn lưu, **không** kiểm tra trùng lịch của người đã đăng ký (BR-22 mục 4 chỉ áp dụng lúc đăng ký). Organiser tự báo người đăng ký qua danh sách có email (FR-OR-06) hoặc file XML (FR-OR-13); người tham gia thấy giờ mới ở FR-PA-06 (Tuấn chốt 10/12, review #150).
  - **Đánh đổi có chủ ý** (Tuấn chốt lại 16/12, #200): sau khi đổi giờ, một người có thể có 2 lượt trùng giờ. Đây là ngoại lệ duy nhất của BR-22 mục 4. Người đó dự phiên nào thì phiên đó được check-in; phiên còn lại thành `Absent` khi chốt điểm danh (BR-29). Hệ thống không tự chọn trước. Người không xem thông báo có thể đến sai giờ và bị tính vắng.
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

### Mẫu JSON
#23 `GET /events/5/sessions`: cùng phạm vi xem với #17 (sự kiện chưa công khai: khách → `404`, Organiser khác → `403`). Response `200` là mảng phiên sắp theo `startAt`, mỗi phần tử giống một phần tử `sessions` của #17 ([FR-PA-03](FR-PA-03-chi-tiet-su-kien.md#mẫu-json)).

#24 `POST /events/5/sessions` và #25 `PUT /sessions/11` (Organiser chủ sự kiện, Admin). Request:
```json
{
  "title": "AI cho người mới",
  "venueId": 1,
  "startAt": "2026-12-20T08:00:00+07:00",
  "endAt": "2026-12-20T10:00:00+07:00",
  "capacity": 100
}
```
Response `201` (#24) hoặc `200` (#25): một phiên. Ở #25, nếu tăng `capacity` thì `confirmedCount`/`waitlistCount` đã tính sau khi đẩy danh sách chờ (BR-23).
```json
{
  "id": 11,
  "title": "AI cho người mới",
  "startAt": "2026-12-20T01:00:00+00:00",
  "endAt": "2026-12-20T03:00:00+00:00",
  "venueId": 1,
  "venueName": "Hội trường A",
  "capacity": 100,
  "confirmedCount": 0,
  "waitlistCount": 0,
  "availableSeats": 100,
  "speakers": []
}
```

#26 `DELETE /sessions/11`: `204`, không có body.

Lỗi:
- Thiếu trường, `startAt ≥ endAt`, phiên ngoài khoảng sự kiện, `capacity` < 1 hoặc > sức chứa địa điểm → `400 VALIDATION_FAILED`.
- Địa điểm không tồn tại hoặc đã xóa, sự kiện/phiên không tồn tại → `404 NOT_FOUND`. Sự kiện của Organiser khác → `403 FORBIDDEN`.
- Trùng giờ phiên khác cùng địa điểm → `409 SCHEDULE_CONFLICT`. Xóa phiên đã có lượt đăng ký → `409 CONFLICT`.
- Sự kiện không ở `Draft`/`Published`, hoặc giảm `capacity` dưới `Confirmed + Attended` → `422 INVALID_STATE`.

## Tiêu chí chấp nhận
- [ ] Given phiên A 08:00–10:00 tại Hội trường A, When tạo phiên B 09:00–11:00 cùng hội trường, Then `409 SCHEDULE_CONFLICT`
- [ ] Given phiên A 08:00–10:00, When tạo phiên B 10:00–12:00 cùng hội trường, Then thành công (khoảng nửa mở)
- [ ] Given phiên capacity 2, đủ 2 `Confirmed` và 3 `Waitlisted`, When tăng capacity lên 4, Then 2 người chờ đầu lên `Confirmed`
