# FR-OR-13: Xuất XML

- **Actor:** Organiser, Admin
- **Tiền điều kiện:** Sự kiện thuộc Organiser này.
- **Quy tắc liên quan:** [BR-50](../01-business-rules.md), [BR-51](../01-business-rules.md)
- **Quyền:** Organiser own (sự kiện có `organiser_id` = mình), Admin. Xem [ma trận quyền](../00-overview.md#7-ma-trận-phân-quyền).

## Luồng chính
1. Organiser mở tab XML, bấm "Xuất danh sách đăng ký".
2. BE dựng file XML mọi lượt đăng ký của sự kiện (mọi trạng thái), sắp theo phiên rồi `registered_at`.
3. Trình duyệt tải file `registrations-event-{id}.xml`.

## Luồng thay thế / lỗi
- Sự kiện chưa có lượt nào → file chỉ có phần gốc `<registrations>` rỗng (vẫn hợp lệ XSD).

## Dữ liệu
Không có dữ liệu nhập.

## Giao diện (web)
- Tab "XML" trong `/organiser/events/:id`.

## API
Số `#` là số endpoint trong [`api-contract.md`](../../api-contract.md).
- #50 `GET /events/{eventId}/registrations/export`

## Tiêu chí chấp nhận
- [ ] Given file vừa xuất, When kiểm tra bằng `registrations.xsd`, Then hợp lệ
- [ ] Given sự kiện có lượt ở đủ 5 trạng thái, Then file chứa đủ các lượt đó, sắp theo phiên rồi `registered_at`
