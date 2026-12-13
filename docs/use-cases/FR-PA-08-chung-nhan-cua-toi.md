# FR-PA-08: Chứng nhận của tôi

- **Actor:** Participant
- **Tiền điều kiện:** Đăng nhập Participant.
- **Quy tắc liên quan:** [BR-33](../01-business-rules.md), [BR-36](../01-business-rules.md)
- **Quyền:** Participant own (Organiser own và Admin cũng xem được 1 chứng nhận). Xem [ma trận quyền](../00-overview.md#7-ma-trận-phân-quyền-đề-xuất).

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

### Mẫu JSON
#48 `GET /me/certificates` (Participant), mới nhất trước. Response `200`:
```json
[
  { "id": 123, "number": "SEV-2026-000123", "eventId": 5, "eventName": "Workshop AI ứng dụng", "organization": "CLB Công nghệ", "issuedAt": "2026-12-21T02:00:00+00:00" }
]
```

#49 `GET /certificates/123` (chủ chứng nhận, Organiser của sự kiện, Admin). Response `200`; FE hiện câu "đã tham gia sự kiện" (BR-36):
```json
{
  "id": 123,
  "number": "SEV-2026-000123",
  "participantName": "Nguyễn Văn An",
  "eventId": 5,
  "eventName": "Workshop AI ứng dụng",
  "organization": "CLB Công nghệ",
  "eventStartAt": "2026-12-20T01:00:00+00:00",
  "eventEndAt": "2026-12-20T09:00:00+00:00",
  "issuedAt": "2026-12-21T02:00:00+00:00"
}
```
Lỗi: chứng nhận của người khác → `403`; không tồn tại → `404`. `organization` là đơn vị của Organiser, trống thì dùng họ tên Organiser. Năm trong số chứng nhận là năm cấp theo giờ Việt Nam.

## Tiêu chí chấp nhận
- [ ] Given chứng nhận id 123 cấp năm 2026, Then số là `SEV-2026-000123`
- [ ] Given Participant A mở chứng nhận của B, Then `403`
