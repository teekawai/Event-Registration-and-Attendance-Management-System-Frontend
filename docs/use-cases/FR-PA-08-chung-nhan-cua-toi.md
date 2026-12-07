# FR-PA-08: Chứng nhận của tôi

- **Actor:** Participant
- **Tiền điều kiện:** Đăng nhập Participant.
- **Quy tắc liên quan:** [BR-33](../01-business-rules.md), [BR-36](../01-business-rules.md)
- **Quyền:** Participant own (Organiser own và Admin cũng xem được 1 chứng nhận). Xem [ma trận quyền](../00-overview.md#7-ma-trận-phân-quyền).

## Luồng chính
1. Participant mở trang Chứng nhận của tôi, thấy danh sách: số chứng nhận, sự kiện, ngày cấp.
2. Bấm 1 chứng nhận → trang chứng nhận dạng in được: nội dung "đã tham gia sự kiện", họ tên, sự kiện, đơn vị tổ chức, thời gian, ngày cấp, số `SEV-{năm}-{id 6 số}`.
3. In hoặc lưu PDF bằng chức năng in của trình duyệt.

## Luồng thay thế / lỗi
- 2a. Chứng nhận của người khác → `403`.

## Dữ liệu
Không có dữ liệu nhập.

## Giao diện (web)
- Trang: `/me/certificates`, trang in `/certificates/:id` (CSS `@media print`, không có menu).

## API
Số `#` là số endpoint trong [`api-contract.md`](../../api-contract.md).
- #48 `GET /me/certificates`
- #49 `GET /certificates/{id}`

## Tiêu chí chấp nhận
- [ ] Given chứng nhận id 123 cấp năm 2026, Then số là `SEV-2026-000123`
- [ ] Given Participant A mở chứng nhận của B, Then `403`
