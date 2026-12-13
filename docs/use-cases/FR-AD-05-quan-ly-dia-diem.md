# FR-AD-05: Quản lý địa điểm

- **Actor:** Admin
- **Tiền điều kiện:** Đăng nhập Admin.
- **Quy tắc liên quan:** [BR-19](../01-business-rules.md), [BR-40](../01-business-rules.md), [BR-41](../01-business-rules.md)
- **Quyền:** Xem: Admin, Organiser. Thêm/sửa/xóa: Admin. Xem [ma trận quyền](../00-overview.md#7-ma-trận-phân-quyền-đề-xuất).

## Luồng chính
1. Admin mở trang Địa điểm (tìm theo tên/địa chỉ, lọc sức chứa tối thiểu, sắp xếp, phân trang).
2. Thêm/sửa: nhập tên, địa chỉ, sức chứa → lưu.
3. Xóa: xác nhận → xóa mềm.

## Luồng thay thế / lỗi
- 2a. Tên trùng → `409`.
- 2b. Giảm sức chứa xuống dưới `capacity` của phiên chưa kết thúc (sắp hoặc đang diễn ra) đang dùng địa điểm → `409` (BR-19 phải đúng cả khi phiên đang chạy).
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

### Mẫu JSON
#11 `GET /venues?q=hội trường&minCapacity=100&sort=-capacity&page=1&pageSize=10` (Admin, Organiser). Phân trang theo [api-contract.md mục 1.5](../../api-contract.md#15-phân-trang-sắp-xếp-tìm-kiếm-nfr-07). `q` tìm gần đúng trên `name` và `address`; `minCapacity` (≥ 1) lọc sức chứa tối thiểu; `sort` theo `name` (mặc định), `capacity`, `createdAt`. Địa điểm đã xóa mềm không có trong danh sách.

Response `200`:
```json
{
  "items": [
    { "id": 1, "name": "Hội trường A", "address": "1 Đại Cồ Việt, Hai Bà Trưng, Hà Nội", "capacity": 300 },
    { "id": 4, "name": "Hội trường C", "address": "144 Xuân Thủy, Cầu Giấy, Hà Nội", "capacity": 120 }
  ],
  "page": 1,
  "pageSize": 10,
  "totalCount": 2,
  "totalPages": 1
}
```

#12 `GET /venues/1` (Admin, Organiser): `200` một phần tử như trong `items`. Không tồn tại hoặc đã xóa → `404 NOT_FOUND`.

#13 `POST /venues` (Admin). Tên và địa chỉ bỏ khoảng trắng 2 đầu.
```json
{ "name": "Hội trường A", "address": "1 Đại Cồ Việt, Hai Bà Trưng, Hà Nội", "capacity": 300 }
```
Response `201` (header `Location: /api/venues/1`): như #12. `capacity` = 0:
```json
{ "status": 400, "code": "VALIDATION_FAILED", "title": "Dữ liệu không hợp lệ.", "errors": { "capacity": ["Sức chứa phải ≥ 1."] } }
```
Tên trùng (2a): `409 CONFLICT`, `errors.name`.

#14 `PUT /venues/1` (Admin): body như #13, response `200` như #12. Giảm sức chứa dưới `capacity` của phiên chưa kết thúc dùng địa điểm (sự kiện chưa `Cancelled`) (2b):
```json
{ "status": 409, "code": "CONFLICT", "title": "Không thể giảm sức chứa xuống 150: có phiên sắp hoặc đang diễn ra tại địa điểm này cần 200 chỗ.", "errors": { "capacity": ["Không thể giảm sức chứa xuống 150: có phiên sắp hoặc đang diễn ra tại địa điểm này cần 200 chỗ."] } }
```

#15 `DELETE /venues/1` (Admin): `204`, không có body. Đang dùng (3a):
```json
{ "status": 409, "code": "CONFLICT", "title": "Địa điểm đang được sử dụng.", "errors": null }
```

## Tiêu chí chấp nhận
- [ ] Given phiên sắp tới dùng "Hội trường A" với capacity 200, When sửa sức chứa hội trường còn 150, Then `409`
- [ ] Given phiên đang diễn ra (đã bắt đầu, chưa kết thúc) dùng "Hội trường A" với capacity 200, When sửa sức chứa hội trường còn 150, Then `409`
- [ ] Given capacity = 0, When lưu, Then `400`
