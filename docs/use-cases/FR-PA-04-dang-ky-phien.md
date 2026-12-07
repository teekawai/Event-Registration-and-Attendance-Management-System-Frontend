# FR-PA-04: Đăng ký phiên

- **Actor:** Participant
- **Tiền điều kiện:** 
  - Đăng nhập Participant.
  - Sự kiện `Published`, chưa quá hạn đăng ký, phiên chưa bắt đầu.
- **Quy tắc liên quan:** [BR-22](../01-business-rules.md), [BR-23](../01-business-rules.md), [BR-24](../01-business-rules.md), [BR-26](../01-business-rules.md), [BR-27](../01-business-rules.md)
- **Quyền:** Participant. Xem [ma trận quyền](../00-overview.md#7-ma-trận-phân-quyền).

## Luồng chính
1. Participant bấm "Đăng ký" ở 1 phiên trên trang chi tiết sự kiện.
2. BE khóa hàng phiên (`SELECT … FOR UPDATE`) và kiểm tra BR-22 theo thứ tự.
3. Còn chỗ → tạo lượt `Confirmed`; hết chỗ → `Waitlisted`. Sinh mã đăng ký 8 ký tự (BR-26), ghi lịch sử (BR-27), trả `201`.
4. FE hiện "Đã xác nhận, mã đăng ký XXXXXXXX" hoặc "Bạn ở danh sách chờ, số thứ tự N".

## Luồng thay thế / lỗi
- 2a. Sự kiện không `Published`, quá hạn hoặc phiên đã bắt đầu → `422 REGISTRATION_CLOSED` (BR-22.1–2).
- 2b. Đã có lượt còn hiệu lực ở phiên → `409 ALREADY_REGISTERED` (BR-22.3).
- 2c. Trùng giờ với phiên khác đã đăng ký → `409 SCHEDULE_CONFLICT`, `detail` nêu tên phiên bị trùng (BR-22.4).
- 2d. Đã hủy trước đó rồi đăng ký lại → tạo lượt **mới**, xếp cuối danh sách chờ nếu hết chỗ.

## Dữ liệu
| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `sessionId` | int (path) | ✓ | Phiên tồn tại |
| (body) | – |  | Rỗng |

## Giao diện (web)
- Nút "Đăng ký" trên `/events/:id`; toast/modal kết quả.

## API
Số `#` là số endpoint trong [`api-contract.md`](../../api-contract.md).
- #35 `POST /sessions/{sessionId}/registrations`

## Tiêu chí chấp nhận
- [ ] Given phiên còn 1 chỗ, When 2 người đăng ký cùng lúc, Then đúng 1 người `Confirmed`, người kia `Waitlisted` số 1
- [ ] Given phiên capacity 2 có 1 `Confirmed`, When người thứ 2 rồi thứ 3 đăng ký, Then `Confirmed` rồi `Waitlisted` số 1 (quy tắc biên)
- [ ] Given đã đăng ký phiên 08:00–10:00, When đăng ký phiên 09:00–11:00 của sự kiện khác, Then `409 SCHEDULE_CONFLICT`
- [ ] Given đã đăng ký, When đăng ký lại, Then `409 ALREADY_REGISTERED`
