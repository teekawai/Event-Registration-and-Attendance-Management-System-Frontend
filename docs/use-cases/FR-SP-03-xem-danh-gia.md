# FR-SP-03: Xem đánh giá

- **Actor:** Speaker
- **Tiền điều kiện:** Phiên được gán cho Speaker này.
- **Quy tắc liên quan:** [BR-32](../01-business-rules.md)
- **Quyền:** Speaker own (phiên). Xem [ma trận quyền](../00-overview.md#7-ma-trận-phân-quyền-đề-xuất).

## Luồng chính
1. Speaker mở tab Đánh giá của phiên.
2. Hệ thống hiện điểm trung bình và danh sách đánh giá **ẩn danh** (không có tên người gửi).

## Luồng thay thế / lỗi
- 2a. Chưa có đánh giá → "Chưa có đánh giá".

## Dữ liệu
| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `rating, sort` |  |  | Như FR-OR-15 |

## Giao diện (web)
- Trang: `/speaker/sessions/:id`, tab "Đánh giá".

## API
Số `#` là số endpoint trong [`api-contract.md`](../../api-contract.md).
- #45 `GET /sessions/{sessionId}/feedbacks` (dùng chung với FR-OR-15)

### Mẫu JSON
Như [FR-OR-15](FR-OR-15-xem-danh-gia.md#mẫu-json), mọi dòng có `"participantName": null`.

## Tiêu chí chấp nhận
- [ ] Given Speaker xem đánh giá, Then `participantName = null` ở mọi dòng
