# FR-CM-05: Giao diện theo role

- **Actor:** Mọi role đã đăng nhập
- **Tiền điều kiện:** Đang đăng nhập.
- **Quy tắc liên quan:** [BR-04](../01-business-rules.md)
- **Quyền:** Mọi role. Xem [ma trận quyền](../00-overview.md#7-ma-trận-phân-quyền-đề-xuất).

## Luồng chính
1. Sau khi đăng nhập hoặc tải lại trang, FE gọi `GET /auth/me` để lấy danh sách role (`roles`).
2. FE dựng menu gồm các mục của **mọi** role người đó có (ví dụ `Participant` + `Staff` thấy cả "Sự kiện", "Đăng ký của tôi" và "Phiên điểm danh").
3. FE bảo vệ route: mỗi route khai báo role được phép; vào được nếu có ít nhất 1 role khớp.

## Luồng thay thế / lỗi
- 3a. Vào route không đúng role → chuyển tới trang `/403`.
- 3b. Chưa đăng nhập mà vào route cần đăng nhập → chuyển tới `/login`, đăng nhập xong quay lại route cũ.

## Dữ liệu
Không có dữ liệu nhập.

## Giao diện (web)
- Layout chung có menu bên trái theo role.
- Trang `/403` "Bạn không có quyền truy cập trang này".

## API
Số `#` là số endpoint trong [`api-contract.md`](../../api-contract.md).
- #3 `GET /auth/me`
- FE chỉ ẩn/hiện giao diện; BE vẫn kiểm tra quyền ở mọi endpoint (BR-04).

## Tiêu chí chấp nhận
- [ ] Given đăng nhập Participant, When gõ URL `/admin/users`, Then thấy trang 403
- [ ] Given đăng nhập Participant, When gọi thẳng API `GET /users`, Then BE trả `403`
- [ ] Given tài khoản `Participant` + `Staff`, Then menu có mục của Participant và "Phiên điểm danh", không có mục của Organiser/Admin
