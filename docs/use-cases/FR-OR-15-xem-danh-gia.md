# FR-OR-15: Xem đánh giá

- **Actor:** Organiser, Admin (Speaker dùng qua FR-SP-03)
- **Tiền điều kiện:** Sự kiện thuộc Organiser này.
- **Quy tắc liên quan:** [BR-32](../01-business-rules.md)
- **Quyền:** Admin, Organiser own, Speaker own. Xem [ma trận quyền](../00-overview.md#7-ma-trận-phân-quyền-đề-xuất).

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

### Mẫu JSON
#45 `GET /sessions/11/feedbacks?rating=4&sort=-createdAt&page=1&pageSize=10` (Admin, Organiser chủ sự kiện, Speaker được gán phiên). Sắp xếp được: `createdAt` (mặc định `-createdAt`), `rating`. `averageRating` và `feedbackCount` tính trên cả phiên, không theo bộ lọc; `averageRating = null` khi chưa có đánh giá. Speaker nhận `participantName = null` (FR-SP-03).

Response `200`:
```json
{
  "sessionId": 11,
  "averageRating": 4.33,
  "feedbackCount": 3,
  "items": [
    { "id": 9, "rating": 4, "comment": "Hay", "participantName": "Nguyễn Văn An", "createdAt": "2026-12-20T05:00:00+00:00" }
  ],
  "page": 1,
  "pageSize": 10,
  "totalCount": 2,
  "totalPages": 1
}
```
Lỗi: Participant → `403`; Organiser khác hoặc Speaker không được gán phiên → `403 FORBIDDEN`; phiên không tồn tại → `404`.

## Tiêu chí chấp nhận
- [ ] Given 3 đánh giá 5, 4, 4, Then trung bình 4.33
- [ ] Given phiên chưa có đánh giá, Then `averageRating = null` và FE hiện "Chưa có đánh giá"
