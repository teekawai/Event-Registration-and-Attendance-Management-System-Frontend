# FR-OR-16: Thống kê sự kiện

- **Actor:** Organiser
- **Tiền điều kiện:** Sự kiện thuộc Organiser này.
- **Quy tắc liên quan:** [Báo cáo và dashboard (BR file mục 10)](../01-business-rules.md#10-báo-cáo-và-dashboard-đề-xuất)
- **Quyền:** Organiser own (BE tự lọc), Admin. Xem [ma trận quyền](../00-overview.md#7-ma-trận-phân-quyền-đề-xuất).

## Luồng chính
1. Organiser mở tab Thống kê của 1 sự kiện. Dùng chung màn dashboard với FR-AD-08, cố định `eventId`, mặc định nhóm theo phiên.
2. Đổi khoảng ngày, chọn phiên → KPI, bảng, 2 biểu đồ cập nhật.
3. Bấm số trong bảng → drill-down.

## Luồng thay thế / lỗi
- 1a. Gửi `eventId` của sự kiện khác → `403`.
- Mẫu số = 0 → tỷ lệ hiển thị "–".

## Dữ liệu
| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `from, to` | date (giờ VN) |  | Theo ngày bắt đầu phiên, gồm 2 đầu; mặc định 90 ngày gần nhất |
| `categoryId` | int |  | Chiều lọc của Admin |
| `eventId` | int | Organiser ✓ | Organiser bắt buộc, phải là sự kiện của mình |
| `sessionId` | int |  | Chiều lọc của Organiser |
| `groupBy` | string |  | `category`, `event`, `session` |

## Giao diện (web)
- Tab "Thống kê" trong `/organiser/events/:id` (component dashboard dùng chung).

## API
Số `#` là số endpoint trong [`api-contract.md`](../../api-contract.md).
- #53 `GET /reports/summary`
- #54 `GET /reports/trend`
- #55 `GET /reports/details`

## Tiêu chí chấp nhận
- [ ] Given Organiser A, When gọi `/reports/summary?eventId=` sự kiện của B, Then `403`
- [ ] Given bấm số `Waitlisted = 5` của 1 phiên, Then drill-down đúng 5 dòng
