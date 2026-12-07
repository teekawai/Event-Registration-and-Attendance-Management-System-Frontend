# FR-AD-08: Thống kê toàn hệ thống

- **Actor:** Admin
- **Tiền điều kiện:** 
  - Đăng nhập Admin.
  - Có dữ liệu seed (NFR-08).
- **Quy tắc liên quan:** [Báo cáo và dashboard (BR file mục 10)](../01-business-rules.md#10-báo-cáo-và-dashboard)
- **Quyền:** Admin (toàn hệ thống). Xem [ma trận quyền](../00-overview.md#7-ma-trận-phân-quyền).

## Luồng chính
1. Admin mở Dashboard. Mặc định: 90 ngày gần nhất, nhóm theo loại sự kiện.
2. Hệ thống hiện 8 KPI, bảng tổng hợp theo nhóm, biểu đồ cột chồng (lượt theo trạng thái) và biểu đồ đường (đăng ký mới theo ngày).
3. Admin đổi khoảng ngày, loại sự kiện, cách nhóm → mọi thành phần cập nhật.
4. Admin bấm một con số trong bảng → mở danh sách lượt đăng ký tạo nên số đó (drill-down).

## Luồng thay thế / lỗi
- 2a. Mẫu số = 0 → tỷ lệ hiển thị "–" (API trả `null`), không hiển thị 0.
- 2b. Không có dữ liệu trong khoảng lọc → bảng trống và biểu đồ có thông báo "Không có dữ liệu".

## Dữ liệu
| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `from, to` | date (giờ VN) |  | Theo ngày bắt đầu phiên, gồm 2 đầu; mặc định 90 ngày gần nhất |
| `categoryId` | int |  | Chiều lọc của Admin |
| `eventId` | int | Organiser ✓ | Organiser bắt buộc, phải là sự kiện của mình |
| `sessionId` | int |  | Chiều lọc của Organiser |
| `groupBy` | string |  | `category`, `event`, `session` |

## Giao diện (web)
- Trang: `/admin/dashboard`
- Thẻ KPI ở trên, bộ lọc, bảng tổng hợp, 2 biểu đồ (thư viện chưa chốt), modal drill-down.

## API
Số `#` là số endpoint trong [`api-contract.md`](../../api-contract.md).
- #53 `GET /reports/summary`
- #54 `GET /reports/trend`
- #55 `GET /reports/details`

## Tiêu chí chấp nhận
- [ ] Given bấm số "Absent = 70" của nhóm Ngày hội việc làm, Then danh sách drill-down có đúng 70 dòng (`totalItems` = 70)
- [ ] Given sự kiện `Draft` hoặc `Cancelled` có lượt đăng ký, Then không được tính vào KPI
- [ ] Given Participant đăng ký thêm 1 lượt trong phạm vi lọc, When tải lại dashboard, Then Tổng lượt đăng ký tăng 1 (kịch bản demo)
