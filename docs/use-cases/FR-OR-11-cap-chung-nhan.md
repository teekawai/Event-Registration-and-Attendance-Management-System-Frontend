# FR-OR-11: Cấp chứng nhận

- **Actor:** Organiser, Admin
- **Tiền điều kiện:** Sự kiện thuộc Organiser này, trạng thái `Completed`.
- **Quy tắc liên quan:** [BR-34](../01-business-rules.md), [BR-35](../01-business-rules.md)
- **Quyền:** Organiser own (sự kiện có `organiser_id` = mình), Admin. Xem [ma trận quyền](../00-overview.md#7-ma-trận-phân-quyền-đề-xuất).

## Luồng chính
1. Trên tab Chứng nhận, Organiser bấm "Cấp cho tất cả người đủ điều kiện" và xác nhận.
2. BE cấp chứng nhận cho mọi người đủ điều kiện mà chưa có, trả số vừa cấp.
3. FE hiện "Đã cấp N chứng nhận" và làm mới danh sách.

## Luồng thay thế / lỗi
- 1a. Sự kiện chưa `Completed` → `422 INVALID_STATE`; nút bị ẩn/disable trên FE.
- 2a. Bấm lần 2 → chỉ cấp cho người mới đủ điều kiện (thường là 0), không lỗi.

## Dữ liệu
Không có dữ liệu nhập.

## Giao diện (web)
- Nút trên tab "Chứng nhận".

## API
Số `#` là số endpoint trong [`api-contract.md`](../../api-contract.md).
- #47 `POST /events/{eventId}/certificates/issue`

### Mẫu JSON
#47 `POST /events/5/certificates/issue` (Organiser chủ sự kiện, Admin), không có body. Response `200`:
```json
{ "issued": 120 }
```
Bấm lại: `{ "issued": 0 }`. Sự kiện chưa `Completed` → `422 INVALID_STATE`.

## Tiêu chí chấp nhận
- [ ] Given 120 người đủ điều kiện, When bấm cấp, Then `issued = 120`; bấm lại, Then `issued = 0`
- [ ] Given 2 request cấp gửi cùng lúc, Then mỗi người vẫn chỉ có 1 chứng nhận (unique DB)
