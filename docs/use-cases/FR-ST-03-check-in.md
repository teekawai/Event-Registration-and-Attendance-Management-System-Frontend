# FR-ST-03: Check-in

- **Actor:** Staff
- **Tiền điều kiện:** 
  - Phiên thuộc sự kiện Staff được gán.
  - Trong cửa sổ check-in: 30 phút trước `startAt` đến `endAt`.
- **Quy tắc liên quan:** [BR-28](../01-business-rules.md), [BR-30](../01-business-rules.md)
- **Quyền:** Staff own (sự kiện được gán qua `event_staff`). Xem [ma trận quyền](../00-overview.md#7-ma-trận-phân-quyền).

## Luồng chính
1. Staff nhập mã đăng ký hoặc email vào ô check-in và bấm "Check-in".
2. BE tìm lượt đăng ký **trong phiên đang chọn**.
3. Lượt `Confirmed` → `Attended`, `check_in_at` = bây giờ, ghi lịch sử với Staff thực hiện.
4. FE hiện tên người vừa check-in, cập nhật số đếm, xóa ô nhập để quét người tiếp theo.

## Luồng thay thế / lỗi
- 2a. Không tìm thấy lượt trong phiên này → `404`.
- 3a. Ngoài cửa sổ check-in → `422 CHECKIN_NOT_ALLOWED`, `detail` nói rõ.
- 3b. Lượt `Waitlisted`/`Cancelled` → `422 CHECKIN_NOT_ALLOWED` kèm lý do.
- 3c. Lượt đã `Attended` → báo "đã check-in lúc …", không ghi lại.
- 3d. Lượt `Absent` (sửa nhầm vắng) → bắt buộc nhập ghi chú, chuyển `Absent → Attended`; thiếu ghi chú → `400`. Sự kiện đã `Completed` → `422` (BR-30).

## Dữ liệu
| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `keyword` | string | ✓ | Mã đăng ký 8 ký tự hoặc email |
| `note` | string | Khi `Absent → Attended` |  |

## Giao diện (web)
- Ô nhập + nút lớn ở đầu `/staff/sessions/:id`, dùng tốt trên điện thoại.

## API
Số `#` là số endpoint trong [`api-contract.md`](../../api-contract.md).
- #41 `POST /sessions/{sessionId}/attendance/check-in`

## Tiêu chí chấp nhận
- [ ] Given phiên bắt đầu 08:00, When check-in lúc 07:29, Then `422`; lúc 07:30, Then thành công
- [ ] Given mã đúng nhưng thuộc phiên khác, When check-in, Then `404`
- [ ] Given đã check-in, When check-in lại, Then báo thời điểm check-in cũ và không tạo dòng lịch sử mới
