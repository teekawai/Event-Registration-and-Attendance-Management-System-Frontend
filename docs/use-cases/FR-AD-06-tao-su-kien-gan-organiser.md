# FR-AD-06: Tạo sự kiện, gán Organiser

- **Actor:** Admin
- **Tiền điều kiện:** 
  - Đăng nhập Admin.
  - Đã có loại sự kiện và tài khoản Organiser.
- **Quy tắc liên quan:** [BR-10](../01-business-rules.md), [BR-14](../01-business-rules.md)
- **Quyền:** Admin. Xem [ma trận quyền](../00-overview.md#7-ma-trận-phân-quyền).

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

## Tiêu chí chấp nhận
- [ ] Given startAt ở quá khứ, When tạo, Then `400`
- [ ] Given tạo thành công, Then trạng thái là `Draft` và `status-history` có 1 dòng `null → Draft`
- [ ] Given registrationDeadline sau startAt, When tạo, Then `400`
