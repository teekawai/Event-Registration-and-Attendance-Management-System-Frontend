# FR-PA-03: Chi tiết sự kiện

- **Actor:** Khách, Participant
- **Tiền điều kiện:** Sự kiện công khai (BR-15).
- **Quy tắc liên quan:** [BR-15](../01-business-rules.md)
- **Quyền:** Public (sự kiện công khai). Xem [ma trận quyền](../00-overview.md#7-ma-trận-phân-quyền).

## Luồng chính
1. Người dùng mở 1 sự kiện.
2. Hệ thống hiện mô tả, loại, đơn vị tổ chức + người liên hệ (họ tên, SĐT, email), thời gian, hạn đăng ký.
3. Danh sách phiên: tiêu đề, giờ, địa điểm, diễn giả, số chỗ còn lại, số người đang chờ.
4. Participant thấy nút "Đăng ký" ở từng phiên (FR-PA-04); khách thấy "Đăng nhập để đăng ký".

## Luồng thay thế / lỗi
- 1a. Sự kiện `Draft`/`Cancelled` hoặc không tồn tại → `404`.
- 4a. Sự kiện không `Published` hoặc đã quá hạn → nút "Đăng ký" bị disable kèm lý do.

## Dữ liệu
Không có dữ liệu nhập.

## Giao diện (web)
- Trang: `/events/:id`.

## API
Số `#` là số endpoint trong [`api-contract.md`](../../api-contract.md).
- #17 `GET /events/{id}`
- #23 `GET /events/{eventId}/sessions`

## Tiêu chí chấp nhận
- [ ] Given phiên capacity 100, 98 chỗ đã chiếm, Then hiện "Còn 2 chỗ"
- [ ] Given phiên hết chỗ, Then nút đổi thành "Vào danh sách chờ"
