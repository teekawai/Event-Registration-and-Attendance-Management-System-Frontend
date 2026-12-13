# FR-SP-02: Người tham dự

- **Actor:** Speaker
- **Tiền điều kiện:** Phiên được gán cho Speaker này.
- **Quy tắc liên quan:** [BR-04](../01-business-rules.md)
- **Quyền:** Speaker own (phiên). Xem [ma trận quyền](../00-overview.md#7-ma-trận-phân-quyền-đề-xuất).

## Luồng chính
1. Speaker mở 1 phiên, tab Người tham dự.
2. Hệ thống hiện danh sách đăng ký và trạng thái có mặt (chỉ xem), kèm số liệu điểm danh (FR-ST-05).

## Luồng thay thế / lỗi
- 1a. Phiên không được gán → `403`.

## Dữ liệu
| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `q, status, sort` |  |  | Như FR-OR-06 |

## Giao diện (web)
- Trang: `/speaker/sessions/:id`, tab "Người tham dự".

## API
Số `#` là số endpoint trong [`api-contract.md`](../../api-contract.md).
- #38 `GET /sessions/{sessionId}/registrations` (dùng chung với FR-OR-06)
- #43 `GET /sessions/{sessionId}/attendance/summary`

## Tiêu chí chấp nhận
- [ ] Given Speaker gọi danh sách đăng ký của phiên không được gán, Then `403`
