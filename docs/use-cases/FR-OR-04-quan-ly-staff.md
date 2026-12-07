# FR-OR-04: Quản lý Staff

- **Actor:** Organiser, Admin
- **Tiền điều kiện:** Sự kiện thuộc Organiser này.
- **Quy tắc liên quan:** [BR-05](../01-business-rules.md), [BR-06](../01-business-rules.md), [BR-07](../01-business-rules.md)
- **Quyền:** Organiser own (sự kiện có `organiser_id` = mình), Admin. Xem [ma trận quyền](../00-overview.md#7-ma-trận-phân-quyền).

## Luồng chính
1. Organiser mở tab Staff, thấy danh sách Staff đã gán.
2. Bấm "Thêm Staff", nhập email của Staff.
3. Nếu email đã là tài khoản Staff do chính Organiser này quản lý → gán luôn, không sửa hồ sơ.
4. Nếu chưa có → tạo tài khoản Staff mới (bắt buộc họ tên, mật khẩu), rồi gán.
5. Gỡ: bấm "Gỡ" → chỉ xóa gán, không xóa tài khoản.

## Luồng thay thế / lỗi
- 3a. Email thuộc role khác Staff → `409`.
- 3c. Email là Staff do Organiser khác quản lý → `409` (BR-07).
- 3b. Staff đã được gán vào sự kiện này → `409`.
- 4a. Thiếu họ tên/mật khẩu khi tạo mới, hoặc sai BR-05/06 → `400`.

## Dữ liệu
| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `email` | string | ✓ | Email hợp lệ, duy nhất toàn hệ thống (BR-01) |
| `fullName` | string | Khi tạo mới | BR-06 |
| `password` | string | Khi tạo mới | BR-05 |
| `phone, organization` | string |  | BR-06 |

## Giao diện (web)
- Tab "Staff" trong `/organiser/events/:id`, modal thêm Staff.

## API
Số `#` là số endpoint trong [`api-contract.md`](../../api-contract.md).
- #27 `GET /events/{eventId}/staff`
- #28 `POST /events/{eventId}/staff`
- #29 `DELETE /events/{eventId}/staff/{userId}`

## Tiêu chí chấp nhận
- [ ] Given email đã thuộc Participant, When thêm làm Staff, Then `409`
- [ ] Given email Staff do Organiser khác tạo, When thêm, Then `409` (BR-07)
- [ ] Given gỡ Staff khỏi sự kiện, Then Staff vẫn đăng nhập được nhưng không còn thấy phiên của sự kiện đó
- [ ] Given email Staff đã có, kèm họ tên khác, When gán, Then tên tài khoản không đổi (BR-07)
