# FR-PA-07: Gửi đánh giá

- **Actor:** Participant
- **Tiền điều kiện:** 
  - Lượt đăng ký của mình ở trạng thái `Attended`.
  - Sự kiện không `Cancelled`.
  - Chưa đánh giá lượt này.
- **Quy tắc liên quan:** [BR-31](../01-business-rules.md), [BR-32](../01-business-rules.md)
- **Quyền:** Participant own. Xem [ma trận quyền](../00-overview.md#7-ma-trận-phân-quyền).

## Luồng chính
1. Participant bấm "Đánh giá" ở lượt đã có mặt.
2. Chọn 1–5 sao, nhập nhận xét (không bắt buộc), gửi.
3. BE lưu đánh giá, trả `201`. FE ẩn nút "Đánh giá" của lượt này.

## Luồng thay thế / lỗi
- 2a. `rating` ngoài 1–5 hoặc nhận xét > 1000 ký tự → `400`.
- 3a. Lượt chưa `Attended` → `422 INVALID_STATE`.
- 3b. Đã đánh giá → `409`. Không có sửa/xóa.

## Dữ liệu
| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `rating` | int | ✓ | 1–5 |
| `comment` | string |  | ≤ 1000 ký tự |

## Giao diện (web)
- Modal đánh giá mở từ `/me/registrations`.

## API
Số `#` là số endpoint trong [`api-contract.md`](../../api-contract.md).
- #44 `POST /registrations/{id}/feedback`

## Tiêu chí chấp nhận
- [ ] Given lượt `Absent`, When gửi đánh giá, Then `422`
- [ ] Given đã đánh giá, When gửi lần 2, Then `409`
