# FR-PA-05: Hủy đăng ký

- **Actor:** Participant
- **Tiền điều kiện:** 
  - Lượt đăng ký của mình, trạng thái `Confirmed` hoặc `Waitlisted`.
  - Phiên chưa bắt đầu.
- **Quy tắc liên quan:** [BR-23](../01-business-rules.md), [BR-25](../01-business-rules.md), [BR-27](../01-business-rules.md)
- **Quyền:** Participant own. Xem [ma trận quyền](../00-overview.md#7-ma-trận-phân-quyền-đề-xuất).

## Luồng chính
1. Participant bấm "Hủy" ở 1 lượt trong Đăng ký của tôi và xác nhận.
2. BE chuyển lượt sang `Cancelled` (không xóa bản ghi), ghi lịch sử.
3. Nếu lượt bị hủy là `Confirmed` → BE tự đẩy người chờ đầu tiên lên `Confirmed` trong cùng transaction (BR-23).
4. FE cập nhật trạng thái lượt.

## Luồng thay thế / lỗi
- 1a. Lượt của người khác → `403`.
- 2a. Trạng thái khác `Confirmed`/`Waitlisted`, hoặc phiên đã bắt đầu → `422 INVALID_STATE`. FE ẩn nút khi `canCancel = false`.

## Dữ liệu
Không có dữ liệu nhập.

## Giao diện (web)
- Nút "Hủy" trên `/me/registrations`.

## API
Số `#` là số endpoint trong [`api-contract.md`](../../api-contract.md).
- #37 `POST /registrations/{id}/cancel`

### Mẫu JSON
#37 `POST /registrations/345/cancel` (Participant chủ lượt), không có body. Response `200`:
```json
{ "id": 345, "code": "K7M2QX9A", "sessionId": 12, "status": "Cancelled", "waitlistPosition": null, "registeredAt": "2026-12-10T02:15:00+00:00" }
```
Lỗi: lượt của người khác → `403 FORBIDDEN`; đã hủy, đã điểm danh hoặc phiên đã bắt đầu → `422 INVALID_STATE`.

## Tiêu chí chấp nhận
- [ ] Given phiên đầy, có người chờ số 1, When 1 người `Confirmed` hủy, Then người chờ số 1 thành `Confirmed` với lịch sử người đổi = hệ thống (quy tắc biên)
- [ ] Given lượt `Waitlisted` hủy, Then không ai được đẩy lên và số thứ tự của người phía sau giảm 1
- [ ] Given phiên đã bắt đầu, When hủy, Then `422`
