# FR-AD-04: Quản lý loại sự kiện

- **Actor:** Admin
- **Tiền điều kiện:** Đăng nhập Admin.
- **Quy tắc liên quan:** [BR-40](../01-business-rules.md), [BR-41](../01-business-rules.md)
- **Quyền:** Xem: Public. Thêm/sửa/xóa: Admin. Xem [ma trận quyền](../00-overview.md#7-ma-trận-phân-quyền-đề-xuất).

## Luồng chính
1. Admin mở trang Loại sự kiện, thấy danh sách (sắp theo tên, kèm số sự kiện).
2. Thêm: nhập tên, mô tả → lưu.
3. Sửa: đổi tên/mô tả → lưu.
4. Xóa: xác nhận → xóa mềm (`is_deleted = true`).

## Luồng thay thế / lỗi
- 2a/3a. Tên trùng (không phân biệt hoa thường, trong bản ghi chưa xóa) → `409 CONFLICT`.
- 4a. Loại đang được dùng bởi sự kiện chưa `Completed`/`Cancelled` → `409`, thông báo "Loại đang được sử dụng".

## Dữ liệu
| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `name` | string | ✓ | ≤ 100 ký tự, duy nhất (BR-40) |
| `description` | string |  |  |

## Giao diện (web)
- Trang: `/admin/categories`
- Bảng + modal thêm/sửa; nút xóa có hộp xác nhận.

## API
Số `#` là số endpoint trong [`api-contract.md`](../../api-contract.md).
- #7 `GET /categories`
- #8 `POST /categories`
- #9 `PUT /categories/{id}`
- #10 `DELETE /categories/{id}`

### Mẫu JSON
#7 `GET /categories` (Public): mảng, không phân trang, sắp theo tên. `eventCount` chỉ đếm sự kiện công khai thuộc loại (`Published`, `RegistrationClosed`, `Completed`; BR-15), khớp với danh sách sự kiện khách xem được; không đếm `Draft` và `Cancelled`. Loại đã xóa mềm không có trong danh sách.

Response `200`:
```json
[
  { "id": 1, "name": "Hội thảo", "description": "Chia sẻ chuyên môn", "eventCount": 4 },
  { "id": 2, "name": "Workshop", "description": null, "eventCount": 0 }
]
```

#8 `POST /categories` (Admin). `name` bắt buộc, ≤ 100 ký tự, bỏ khoảng trắng 2 đầu; `description` ≤ 500 ký tự, rỗng thì lưu `null`.
```json
{ "name": "Workshop", "description": "Thực hành theo nhóm" }
```
Response `201` (header `Location: /api/categories`, vì không có endpoint xem 1 loại):
```json
{ "id": 2, "name": "Workshop", "description": "Thực hành theo nhóm", "eventCount": 0 }
```
Tên trùng (2a):
```json
{ "status": 409, "code": "CONFLICT", "title": "Tên loại sự kiện đã tồn tại.", "errors": { "name": ["Tên loại sự kiện đã tồn tại."] } }
```

#9 `PUT /categories/2` (Admin): body như #8, response `200` như #8. Loại không tồn tại hoặc đã xóa → `404 NOT_FOUND`. Đổi hoa thường tên của chính loại đó được phép.

#10 `DELETE /categories/2` (Admin): `204`, không có body. Đang dùng (4a):
```json
{ "status": 409, "code": "CONFLICT", "title": "Loại đang được sử dụng.", "errors": null }
```

## Tiêu chí chấp nhận
- [ ] Given đã có "Workshop", When thêm "workshop", Then `409`
- [ ] Given loại đã xóa mềm, Then không còn trong dropdown chọn loại, nhưng sự kiện cũ vẫn hiện đúng tên loại
- [ ] Given loại đang dùng bởi sự kiện `Published`, When xóa, Then `409`
