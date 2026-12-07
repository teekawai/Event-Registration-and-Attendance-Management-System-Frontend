# FR-PA-06: Đăng ký của tôi

- **Actor:** Participant
- **Tiền điều kiện:** Đăng nhập Participant.
- **Quy tắc liên quan:** [BR-15](../01-business-rules.md), [BR-24](../01-business-rules.md), [BR-25](../01-business-rules.md), [BR-31](../01-business-rules.md)
- **Quyền:** Participant (chỉ lượt của mình). Xem [ma trận quyền](../00-overview.md#7-ma-trận-phân-quyền).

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

## Tiêu chí chấp nhận
- [ ] Given sự kiện bị hủy, Then lượt vẫn hiện với trạng thái `Cancelled`
- [ ] Given lượt `Waitlisted`, Then hiện số thứ tự chờ
