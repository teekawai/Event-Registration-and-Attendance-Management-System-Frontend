# FR-OR-01: Xem và sửa sự kiện

- **Actor:** Organiser (Admin dùng chung màn này qua FR-AD-07)
- **Tiền điều kiện:** 
  - Đăng nhập Organiser.
  - Sự kiện thuộc Organiser này.
- **Quy tắc liên quan:** [BR-04](../01-business-rules.md), [BR-10](../01-business-rules.md), [BR-11](../01-business-rules.md), [BR-18](../01-business-rules.md)
- **Quyền:** Organiser own (sự kiện có `organiser_id` = mình), Admin. Xem [ma trận quyền](../00-overview.md#7-ma-trận-phân-quyền-đề-xuất).

## Luồng chính
1. Organiser mở "Sự kiện của tôi" (mọi trạng thái của mình), chọn 1 sự kiện.
2. Hệ thống hiện thông tin sự kiện + các phiên.
3. Organiser bấm "Sửa", đổi tên, mô tả, loại, thời gian, hạn đăng ký → lưu.

## Luồng thay thế / lỗi
- 1a. Mở sự kiện của Organiser khác → `403`.
- 3a. Sự kiện không ở `Draft`/`Published` → `422 INVALID_STATE` (BR-11).
- 3b. Đổi thời gian (ở `Draft` hoặc `Published`) làm phiên nằm ngoài khoảng sự kiện → `422` (BR-11, BR-18).
- 3c. Organiser gửi `organiserId` → BE bỏ qua (chỉ Admin đổi được).

## Dữ liệu
| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `name, description, categoryId` |  | ✓ (trừ description) | Như FR-AD-06 |
| `startAt, endAt, registrationDeadline` | datetime (UTC) | ✓ | BR-10 |

## Giao diện (web)
- Trang: `/organiser/events` (Sự kiện của tôi), chi tiết `/organiser/events/:id` với các tab: Thông tin, Phiên, Staff, Đăng ký, Chứng nhận, XML, Đánh giá, Thống kê.

## API
Số `#` là số endpoint trong [`api-contract.md`](../../api-contract.md).
- #16 `GET /events`
- #17 `GET /events/{id}`
- #19 `PUT /events/{id}`

### Mẫu JSON
#19 `PUT /events/5` (Organiser chủ sự kiện, Admin). Request (`organiserId` chỉ Admin dùng, Organiser gửi lên bị bỏ qua):
```json
{
  "name": "Workshop AI ứng dụng (đổi tên)",
  "description": "Giới thiệu các ứng dụng AI trong công việc.",
  "categoryId": 2,
  "startAt": "2026-12-20T08:00:00+07:00",
  "endAt": "2026-12-20T17:00:00+07:00",
  "registrationDeadline": "2026-12-19T08:00:00+07:00"
}
```
Response `200`: như #17 ([FR-PA-03](FR-PA-03-chi-tiet-su-kien.md#mẫu-json)).

Lỗi:
- Sự kiện không ở `Draft`/`Published`, hoặc giờ mới làm phiên nằm ngoài sự kiện → `422 INVALID_STATE`.
- Sự kiện của Organiser khác → `403 FORBIDDEN`. `startAt ≥ endAt` hoặc hạn đăng ký sau `startAt` → `400 VALIDATION_FAILED`.

## Tiêu chí chấp nhận
- [ ] Given sự kiện `RegistrationClosed`, When sửa tên, Then `422`
- [ ] Given sự kiện của Organiser khác, When gọi `PUT`, Then `403`
