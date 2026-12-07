# FR-AD-05: Quản lý địa điểm

- **Actor:** Admin
- **Tiền điều kiện:** Đăng nhập Admin.
- **Quy tắc liên quan:** [BR-19](../01-business-rules.md), [BR-40](../01-business-rules.md), [BR-41](../01-business-rules.md)
- **Quyền:** Xem: Admin, Organiser. Thêm/sửa/xóa: Admin. Xem [ma trận quyền](../00-overview.md#7-ma-trận-phân-quyền).

## Luồng chính
1. Admin mở trang Địa điểm (tìm theo tên/địa chỉ, lọc sức chứa tối thiểu, sắp xếp, phân trang).
2. Thêm/sửa: nhập tên, địa chỉ, sức chứa → lưu.
3. Xóa: xác nhận → xóa mềm.

## Luồng thay thế / lỗi
- 2a. Tên trùng → `409`.
- 2b. Giảm sức chứa xuống dưới `capacity` của phiên chưa diễn ra đang dùng địa điểm → `409`.
- 3a. Địa điểm đang được dùng bởi sự kiện chưa `Completed`/`Cancelled` → `409` (BR-41).

## Dữ liệu
| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `name` | string | ✓ | ≤ 150 ký tự, duy nhất (BR-40) |
| `address` | string | ✓ | ≤ 300 ký tự |
| `capacity` | int | ✓ | ≥ 1 |

## Giao diện (web)
- Trang: `/admin/venues`

## API
Số `#` là số endpoint trong [`api-contract.md`](../../api-contract.md).
- #11 `GET /venues`
- #12 `GET /venues/{id}`
- #13 `POST /venues`
- #14 `PUT /venues/{id}`
- #15 `DELETE /venues/{id}`

## Tiêu chí chấp nhận
- [ ] Given phiên sắp tới dùng "Hội trường A" với capacity 200, When sửa sức chứa hội trường còn 150, Then `409`
- [ ] Given capacity = 0, When lưu, Then `400`
