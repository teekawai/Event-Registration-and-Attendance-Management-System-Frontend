# FR-PA-06: Đăng ký của tôi

- **Actor:** Participant
- **Tiền điều kiện:** Đăng nhập Participant.
- **Quy tắc liên quan:** [BR-15](../01-business-rules.md), [BR-24](../01-business-rules.md), [BR-25](../01-business-rules.md), [BR-31](../01-business-rules.md)
- **Quyền:** Participant (chỉ lượt của mình). Xem [ma trận quyền](../00-overview.md#7-ma-trận-phân-quyền-đề-xuất).

## Luồng chính
1. Participant mở trang Đăng ký của tôi.
2. Hệ thống hiện mọi lượt của mình (kể cả sự kiện đã `Cancelled`): sự kiện, phiên, giờ, địa điểm, trạng thái, số thứ tự chờ, **mã đăng ký** để check-in.
3. Lọc theo trạng thái/sự kiện; sắp xếp theo giờ phiên hoặc thời điểm đăng ký.
4. Nút "Hủy" (FR-PA-05) và "Đánh giá" (FR-PA-07) hiện theo `canCancel`/`canFeedback`.

## Luồng thay thế / lỗi
- 2a. Chưa có lượt nào → gợi ý đi tới `/events`.

## Dữ liệu
| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `status` | RegistrationStatus |  |  |
| `eventId` | int |  |  |
| `sort` | string |  | `registeredAt`, `sessionStartAt` |

## Giao diện (web)
- Trang: `/me/registrations`. Mã đăng ký hiển thị to, dễ đọc cho Staff.

## API
Số `#` là số endpoint trong [`api-contract.md`](../../api-contract.md).
- #36 `GET /me/registrations`
- #39 `GET /registrations/{id}`

### Mẫu JSON
#36 `GET /me/registrations?status=Waitlisted&sort=sessionStartAt&page=1&pageSize=10` (Participant). Mặc định `sort=-registeredAt`. Response `200`:
```json
{
  "items": [
    {
      "id": 346,
      "code": "P4TR8WZC",
      "status": "Waitlisted",
      "waitlistPosition": 1,
      "registeredAt": "2026-12-10T02:20:00+00:00",
      "checkInAt": null,
      "sessionId": 13,
      "sessionTitle": "Thực hành prompt",
      "sessionStartAt": "2026-12-20T03:00:00+00:00",
      "sessionEndAt": "2026-12-20T05:00:00+00:00",
      "venueName": "Hội trường A",
      "eventId": 5,
      "eventName": "Workshop AI ứng dụng",
      "eventStatus": "Published",
      "canCancel": true,
      "canFeedback": false
    }
  ],
  "page": 1,
  "pageSize": 10,
  "totalCount": 1,
  "totalPages": 1
}
```
#39 `GET /registrations/{id}`: mẫu ở FR-OR-07.

## Tiêu chí chấp nhận
- [ ] Given sự kiện bị hủy, Then lượt vẫn hiện với trạng thái `Cancelled`
- [ ] Given lượt `Waitlisted`, Then hiện số thứ tự chờ
