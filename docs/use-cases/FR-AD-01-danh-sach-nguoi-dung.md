# FR-AD-01: Danh sách người dùng

- **Actor:** Admin
- **Tiền điều kiện:** Đăng nhập Admin.
- **Quy tắc liên quan:** [BR-04](../01-business-rules.md)
- **Quyền:** Admin. Xem [ma trận quyền](../00-overview.md#7-ma-trận-phân-quyền).

## Luồng chính
1. Admin mở trang Người dùng.
2. Hệ thống hiện bảng người dùng, mặc định mới tạo trước, 20 dòng/trang.
3. Admin tìm theo tên/email, lọc theo role, sắp xếp theo cột, chuyển trang.

## Luồng thay thế / lỗi
- 3a. `sort` không hỗ trợ → `400`.

## Dữ liệu
| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `q` | string |  | Tìm trong họ tên, email |
| `role` | Role |  | Lọc theo role |
| `sort` | string |  | `fullName`, `email`, `createdAt`, thêm `-` để giảm dần |
| `page, pageSize` | int |  | Mặc định 1, 20; tối đa 100 |

## Giao diện (web)
- Trang: `/admin/users`
- Bảng: họ tên, email, role, đơn vị, SĐT, ngày tạo. Nút "Tạo Organiser" (FR-AD-02).

## API
Số `#` là số endpoint trong [`api-contract.md`](../../api-contract.md).
- #4 `GET /users`

## Tiêu chí chấp nhận
- [ ] Given có 137 người dùng, When mở trang, Then thấy 20 dòng và 7 trang
- [ ] Given lọc role = Staff và q = "hung", Then chỉ thấy Staff có tên/email chứa "hung"
