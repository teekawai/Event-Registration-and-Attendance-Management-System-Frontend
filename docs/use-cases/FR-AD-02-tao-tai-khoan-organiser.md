# FR-AD-02: Tạo tài khoản Organiser

- **Actor:** Admin
- **Tiền điều kiện:** Đăng nhập Admin.
- **Quy tắc liên quan:** [BR-01](../01-business-rules.md), [BR-05](../01-business-rules.md), [BR-06](../01-business-rules.md)
- **Quyền:** Admin. Xem [ma trận quyền](../00-overview.md#7-ma-trận-phân-quyền).

## Luồng chính
1. Admin bấm "Tạo Organiser" trên trang Người dùng.
2. Admin nhập email, mật khẩu, họ tên người đại diện, SĐT, tên đơn vị.
3. FE validate, gọi API.
4. BE tạo user role `Organiser`, trả `201`.
5. FE đóng form, làm mới danh sách, hiện toast thành công. Admin tự báo mật khẩu cho đơn vị (A4).

## Luồng thay thế / lỗi
- 3a. Sai ràng buộc (BR-05, BR-06) → `400`, lỗi gắn vào ô nhập.
- 4a. Email đã tồn tại (BR-01) → `409 CONFLICT`.

## Dữ liệu
| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `email` | string | ✓ | Email hợp lệ, duy nhất toàn hệ thống (BR-01) |
| `password` | string | ✓ | 8–64 ký tự, ≥ 1 chữ cái và ≥ 1 chữ số (BR-05) |
| `fullName` | string | ✓ | 2–100 ký tự (BR-06) |
| `phone` | string |  | 9–15 chữ số, cho phép `+` đầu |
| `organization` | string | ✓ | ≤ 200 ký tự |

## Giao diện (web)
- Modal "Tạo Organiser" trên `/admin/users`.

## API
Số `#` là số endpoint trong [`api-contract.md`](../../api-contract.md).
- #5 `POST /users/organisers`

## Tiêu chí chấp nhận
- [ ] Given email `CLB@uni.edu.vn` đã có dạng `clb@uni.edu.vn`, When tạo, Then `409`
- [ ] Given mật khẩu `abcdefgh` (không có số), When tạo, Then `400` lỗi ở trường `password`
- [ ] Given tạo thành công, When Organiser đó đăng nhập, Then vào được `/organiser/events`
