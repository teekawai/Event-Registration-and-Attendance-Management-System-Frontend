# FR-AD-06: Tạo sự kiện, gán Organiser

- **Actor:** Admin
- **Tiền điều kiện:** 
  - Đăng nhập Admin.
  - Đã có loại sự kiện và tài khoản Organiser.
- **Quy tắc liên quan:** [BR-10](../01-business-rules.md), [BR-14](../01-business-rules.md)
- **Quyền:** Admin. Xem [ma trận quyền](../00-overview.md#7-ma-trận-phân-quyền-đề-xuất).

## Luồng chính
1. Admin bấm "Tạo sự kiện".
2. Admin nhập tên, mô tả, chọn loại, chọn Organiser phụ trách, thời gian bắt đầu/kết thúc, hạn đăng ký.
3. FE validate, đổi giờ VN sang UTC, gọi API.
4. BE tạo sự kiện trạng thái `Draft` và ghi lịch sử `null → Draft` trong cùng transaction (BR-14).
5. FE chuyển tới trang chi tiết sự kiện.

## Luồng thay thế / lỗi
- 3a. Sai thời gian (BR-10) → `400`.
- 4a. Loại hoặc Organiser không tồn tại → `404`.

## Dữ liệu
| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `name` | string | ✓ | Không rỗng |
| `description` | string |  |  |
| `categoryId` | int | ✓ | Tồn tại, chưa xóa |
| `organiserId` | int | ✓ | User role Organiser |
| `startAt` | datetime (UTC) | ✓ | Ở tương lai; `< endAt` (BR-10) |
| `endAt` | datetime (UTC) | ✓ | `> startAt` |
| `registrationDeadline` | datetime (UTC) | ✓ | `≤ startAt` |

## Giao diện (web)
- Trang: `/admin/events/new`
- Dropdown Organiser hiện "họ tên – đơn vị".

## API
Số `#` là số endpoint trong [`api-contract.md`](../../api-contract.md).
- #18 `POST /events`
- #6 `GET /users/organisers/options`
- #7 `GET /categories`

### Mẫu JSON
#18 `POST /events` (Admin). Request:
```json
{
  "name": "Workshop AI ứng dụng",
  "description": "Giới thiệu các ứng dụng AI trong công việc.",
  "categoryId": 2,
  "organiserId": 3,
  "startAt": "2026-12-20T08:00:00+07:00",
  "endAt": "2026-12-20T16:00:00+07:00",
  "registrationDeadline": "2026-12-19T08:00:00+07:00"
}
```
Response `201`, header `Location: /api/events/5`, body như #17 ([FR-PA-03](FR-PA-03-chi-tiet-su-kien.md#mẫu-json)) với `"status": "Draft"`, `"sessions": []`.

Lỗi `400` (BR-10):
```json
{
  "status": 400,
  "code": "VALIDATION_FAILED",
  "title": "Thời gian bắt đầu phải ở tương lai.",
  "errors": { "startAt": ["Thời gian bắt đầu phải ở tương lai."] }
}
```
Loại hoặc Organiser không tồn tại → `404 NOT_FOUND`. Role khác Admin → `403 FORBIDDEN`.

## Tiêu chí chấp nhận
- [ ] Given startAt ở quá khứ, When tạo, Then `400`
- [ ] Given tạo thành công, Then trạng thái là `Draft` và `status-history` có 1 dòng `null → Draft`
- [ ] Given registrationDeadline sau startAt, When tạo, Then `400`
