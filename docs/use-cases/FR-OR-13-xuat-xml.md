# FR-OR-13: Xuất XML

- **Actor:** Organiser, Admin
- **Tiền điều kiện:** Sự kiện thuộc Organiser này.
- **Quy tắc liên quan:** [BR-50](../01-business-rules.md), [BR-51](../01-business-rules.md)
- **Quyền:** Organiser own (sự kiện có `organiser_id` = mình), Admin. Xem [ma trận quyền](../00-overview.md#7-ma-trận-phân-quyền-đề-xuất).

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

#50 `GET /events/5/registrations/export` (Organiser chủ sự kiện, Admin): `200`, `Content-Type: application/xml`, `Content-Disposition: attachment; filename=registrations-event-5.xml`. Thời gian ghi theo UTC. Phần tử `phone` bỏ khi không có. XSD ở `Event-Registration-and-Attendance-Management-System-Backend/Xml/registrations.xsd`, tải qua #52.
```xml
<?xml version="1.0" encoding="utf-8"?>
<registrations eventId="5" exportedAt="2026-12-10T09:00:00+00:00">
  <registration>
    <email>an.nguyen@example.com</email>
    <fullName>Nguyễn Văn An</fullName>
    <phone>0901234567</phone>
    <categoryName>Hội thảo</categoryName>
    <eventId>5</eventId>
    <sessionId>12</sessionId>
    <sessionStartAt>2026-12-20T01:00:00+00:00</sessionStartAt>
    <status>Attended</status>
  </registration>
</registrations>
```
Sự kiện của Organiser khác: `403`; không tồn tại: `404`.

## Tiêu chí chấp nhận
- [ ] Given file vừa xuất, When kiểm tra bằng `registrations.xsd`, Then hợp lệ
- [ ] Given sự kiện có lượt ở đủ 5 trạng thái, Then file chứa đủ các lượt đó, sắp theo phiên rồi `registered_at`
