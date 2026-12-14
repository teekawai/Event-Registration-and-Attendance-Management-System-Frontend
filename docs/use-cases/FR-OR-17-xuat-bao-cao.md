# FR-OR-17: Xuất báo cáo

- **Actor:** Organiser
- **Tiền điều kiện:** Đang xem thống kê sự kiện (FR-OR-16).
- **Quy tắc liên quan:** [Báo cáo và dashboard (BR file mục 10)](../01-business-rules.md#10-báo-cáo-và-dashboard-đề-xuất)
- **Quyền:** Organiser own, Admin. Xem [ma trận quyền](../00-overview.md#7-ma-trận-phân-quyền-đề-xuất).

## Luồng chính
1. Dùng chung chức năng với FR-AD-09, bộ lọc là bộ lọc của sự kiện đang xem.

## Luồng thay thế / lỗi
- Như FR-AD-09.

## Dữ liệu
| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `from, to` | date (giờ VN) |  | Theo ngày bắt đầu phiên, gồm 2 đầu; mặc định 90 ngày gần nhất |
| `categoryId` | int |  | Chiều lọc của Admin |
| `eventId` | int | Organiser ✓ | Organiser bắt buộc, phải là sự kiện của mình |
| `sessionId` | int |  | Chiều lọc của Organiser |
| `groupBy` | string |  | `category`, `event`, `session` |
| `format` | string | ✓ | `csv`, `xml` |

## Giao diện (web)
- 2 nút xuất trên tab "Thống kê".

## API
Số `#` là số endpoint trong [`api-contract.md`](../../api-contract.md).
- #56 `GET /reports/export`

## Tiêu chí chấp nhận
- [ ] Given Organiser xuất CSV, Then file chỉ chứa phiên của sự kiện đang xem
