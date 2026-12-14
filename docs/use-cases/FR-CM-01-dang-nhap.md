# FR-CM-01: Đăng nhập

- **Actor:** Mọi role (Admin, Organiser, Staff, Speaker, Participant)
- **Tiền điều kiện:** 
  - Chưa đăng nhập (hoặc access token đã hết hạn).
  - Tài khoản đã tồn tại.
- **Quy tắc liên quan:** [BR-01](../01-business-rules.md), [BR-02](../01-business-rules.md), [BR-03](../01-business-rules.md), [BR-05](../01-business-rules.md)
- **Quyền:** Public. Xem [ma trận quyền](../00-overview.md#7-ma-trận-phân-quyền-đề-xuất).

## Luồng chính
1. Người dùng mở trang đăng nhập, nhập email + mật khẩu, bấm "Đăng nhập".
2. FE validate (email hợp lệ, mật khẩu không rỗng) rồi gọi API.
3. BE chuẩn hóa email về chữ thường (BR-01), so mật khẩu bằng BCrypt.
4. BE trả access token và refresh token (JWT, BR-03) cùng thông tin user và **danh sách role** (`roles`).
5. FE lưu hai token, chuyển tới trang chủ theo role (FR-CM-05).

## Luồng thay thế / lỗi
- Access token hết hạn: FE gọi `POST /auth/refresh` (#3a) bằng refresh token rồi thử lại; refresh token cũng hết hạn thì về `/login`.
- 2a. Thiếu/sai định dạng → `400 VALIDATION_FAILED`, FE hiện lỗi dưới ô nhập.
- 3a. Sai email **hoặc** sai mật khẩu **hoặc** tài khoản chưa kích hoạt (A4) → `401 INVALID_CREDENTIALS`, cùng một thông báo "Email hoặc mật khẩu không đúng" (BR-02). FE có thể gợi ý "Chưa có mật khẩu? Đăng ký bằng email này".

## Dữ liệu
| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `email` | string | ✓ | Định dạng email; không phân biệt hoa thường |
| `password` | string | ✓ | Không rỗng |

## Giao diện (web)
- Trang: `/login`
- Sau khi đăng nhập: Admin → `/admin/events`, Organiser → `/organiser/events`, tài khoản cá nhân → `/events` (menu có thêm mục Staff/Speaker nếu có role đó, FR-CM-05).

## API
Số `#` là số endpoint trong [`api-contract.md`](../../api-contract.md).
- #2 `POST /auth/login`

## Tiêu chí chấp nhận
- [ ] Given email viết hoa `an.nguyen@example.com`, When đăng nhập đúng mật khẩu, Then thành công (BR-01)
- [ ] Given email không tồn tại, When đăng nhập, Then `401` với thông báo giống hệt trường hợp sai mật khẩu
- [ ] Given đăng nhập thành công, Then các request sau được nhận diện đúng user và role
- [ ] Given access token hết hạn, When gọi refresh với refresh token còn hạn, Then nhận access token mới
