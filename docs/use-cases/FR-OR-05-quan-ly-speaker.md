# FR-OR-05: Quản lý Speaker

- **Actor:** Organiser, Admin
- **Tiền điều kiện:** Sự kiện thuộc Organiser này.
- **Quy tắc liên quan:** [BR-05](../01-business-rules.md), [BR-06](../01-business-rules.md), [BR-07](../01-business-rules.md)
- **Quyền:** Organiser own (sự kiện có `organiser_id` = mình), Admin. Xem [ma trận quyền](../00-overview.md#7-ma-trận-phân-quyền).

## Luồng chính
1. Organiser mở 1 phiên trong tab Phiên, xem danh sách Speaker của phiên.
2. Thêm Speaker theo email, giống FR-OR-04, gán vào **phiên**.
3. Gỡ Speaker khỏi phiên (không xóa tài khoản).

## Luồng thay thế / lỗi
- 2a. Email thuộc role khác Speaker → `409`.
- 2c. Email là Speaker do Organiser khác quản lý → `409` (BR-07).
- 2b. Đã gán vào phiên này → `409`.
- 2c. Thiếu họ tên/mật khẩu khi tạo mới → `400`.

## Dữ liệu
| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `email` | string | ✓ | Email hợp lệ, duy nhất toàn hệ thống (BR-01) |
| `fullName` | string | Khi tạo mới | BR-06 |
| `password` | string | Khi tạo mới | BR-05 |
| `phone, organization` | string |  | `organization` hiện ở trang công khai (ví dụ "FPT Software") |

## Giao diện (web)
- Phần "Diễn giả" trong chi tiết phiên, tab "Phiên" của `/organiser/events/:id`.

## API
Số `#` là số endpoint trong [`api-contract.md`](../../api-contract.md).
- #30 `GET /sessions/{sessionId}/speakers`
- #31 `POST /sessions/{sessionId}/speakers`
- #32 `DELETE /sessions/{sessionId}/speakers/{userId}`

## Tiêu chí chấp nhận
- [ ] Given gán Speaker vào phiên, Then trang chi tiết sự kiện công khai hiện tên + đơn vị của Speaker ở phiên đó
- [ ] Given email Speaker do Organiser khác tạo, When gán, Then `409` (BR-07)
- [ ] Given Speaker đã gán, When gán lại vào cùng phiên, Then `409`
