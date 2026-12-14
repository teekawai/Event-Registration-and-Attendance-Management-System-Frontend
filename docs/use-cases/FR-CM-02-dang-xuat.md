# FR-CM-02: Đăng xuất

- **Actor:** Mọi role đã đăng nhập
- **Tiền điều kiện:** Đang đăng nhập.
- **Quy tắc liên quan:** [BR-03](../01-business-rules.md)
- **Quyền:** Mọi role. Xem [ma trận quyền](../00-overview.md#7-ma-trận-phân-quyền-đề-xuất).

## Luồng chính
1. Người dùng bấm "Đăng xuất" ở menu tài khoản.
2. FE xóa access token và refresh token khỏi bộ nhớ.
3. FE chuyển về `/login`.

## Luồng thay thế / lỗi
- Refresh token hết hạn (sau khi đã thử refresh, FR-CM-01): mọi API trả `401 UNAUTHORIZED` → FE tự đăng xuất như trên và báo "Phiên đăng nhập đã hết hạn".

## Dữ liệu
Không có dữ liệu nhập.

## Giao diện (web)
- Nút "Đăng xuất" trong menu tài khoản ở header (mọi trang sau đăng nhập).

## API
Số `#` là số endpoint trong [`api-contract.md`](../../api-contract.md).
- Không có endpoint. Lưu ý (BR-03): refresh token stateless không thu hồi được trước khi hết hạn, nên đăng xuất chỉ xóa token phía FE.

## Tiêu chí chấp nhận
- [ ] Given đã đăng xuất, When bấm Back của trình duyệt vào trang cần đăng nhập, Then bị chuyển về `/login`
- [ ] Given refresh token hết hạn, When gọi API bất kỳ, Then FE tự đăng xuất và hiện thông báo
