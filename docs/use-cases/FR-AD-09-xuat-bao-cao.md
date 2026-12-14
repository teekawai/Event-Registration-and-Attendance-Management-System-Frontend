# FR-AD-09: Xuất báo cáo

- **Actor:** Admin
- **Tiền điều kiện:** Đang xem dashboard (FR-AD-08).
- **Quy tắc liên quan:** [Báo cáo và dashboard (BR file mục 10)](../01-business-rules.md#10-báo-cáo-và-dashboard-đề-xuất)
- **Quyền:** Admin. Xem [ma trận quyền](../00-overview.md#7-ma-trận-phân-quyền-đề-xuất).

## Luồng chính
1. Admin bấm "Xuất CSV" hoặc "Xuất XML".
2. FE gọi API với đúng bộ lọc đang xem.
3. Trình duyệt tải file `sevent-report-{from}-{to}.{csv|xml}` chứa bảng tổng hợp đang xem.

## Luồng thay thế / lỗi
- 2a. `format` khác `csv`/`xml` → `400`.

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
- 2 nút xuất trên `/admin/dashboard`.

## API
Số `#` là số endpoint trong [`api-contract.md`](../../api-contract.md).
- #56 `GET /reports/export`

## Tiêu chí chấp nhận
- [ ] Given file CSV mở bằng Excel, Then tiếng Việt hiển thị đúng (UTF-8 có BOM) và dòng đầu là tiêu đề tiếng Việt
- [ ] Given bộ lọc đang xem, Then số dòng và số liệu trong file khớp với bảng trên màn hình
