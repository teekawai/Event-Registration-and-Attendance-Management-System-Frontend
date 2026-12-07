# FR-OR-15: Xem đánh giá

- **Actor:** Organiser, Admin (Speaker dùng qua FR-SP-03)
- **Tiền điều kiện:** Sự kiện thuộc Organiser này.
- **Quy tắc liên quan:** [BR-32](../01-business-rules.md)
- **Quyền:** Admin, Organiser own, Speaker own. Xem [ma trận quyền](../00-overview.md#7-ma-trận-phân-quyền).

## Luồng chính
1. Organiser mở tab Đánh giá, chọn phiên.
2. Hệ thống hiện điểm trung bình (2 chữ số thập phân), số lượt đánh giá, danh sách đánh giá: sao, nhận xét, người gửi, thời điểm.
3. Lọc theo số sao, sắp xếp theo thời gian hoặc số sao, phân trang.

## Luồng thay thế / lỗi
- 2a. Chưa có đánh giá → "Chưa có đánh giá" (không hiện 0).

## Dữ liệu
| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `rating` | int |  | Lọc 1–5 |
| `sort` | string |  | `createdAt`, `rating` |

## Giao diện (web)
- Tab "Đánh giá" trong `/organiser/events/:id`.

## API
Số `#` là số endpoint trong [`api-contract.md`](../../api-contract.md).
- #45 `GET /sessions/{sessionId}/feedbacks`

## Tiêu chí chấp nhận
- [ ] Given 3 đánh giá 5, 4, 4, Then trung bình 4.33
- [ ] Given phiên chưa có đánh giá, Then `averageRating = null` và FE hiện "Chưa có đánh giá"
