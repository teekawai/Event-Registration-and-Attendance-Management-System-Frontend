# FR-AD-07: Quản lý tất cả sự kiện

- **Actor:** Admin
- **Tiền điều kiện:** Đăng nhập Admin.
- **Quy tắc liên quan:** [BR-10](../01-business-rules.md), [BR-11](../01-business-rules.md), [BR-12](../01-business-rules.md), [BR-13](../01-business-rules.md), [BR-14](../01-business-rules.md), [BR-16](../01-business-rules.md)
- **Quyền:** Admin (vượt kiểm tra sở hữu). Xem [ma trận quyền](../00-overview.md#7-ma-trận-phân-quyền-đề-xuất).

## Luồng chính
1. Admin mở danh sách sự kiện (mọi trạng thái).
2. Lọc theo Organiser, loại, khoảng ngày, trạng thái; tìm theo tên; sắp xếp; phân trang.
3. Mở 1 sự kiện để xem/sửa (như FR-OR-01, có thêm đổi Organiser), đổi trạng thái (như FR-OR-02), hoặc xóa.

## Luồng thay thế / lỗi
- 3a. Sửa khi sự kiện không ở `Draft`/`Published` → `422 INVALID_STATE` (BR-11).
- 3b. Xóa sự kiện không ở `Draft` → `422 INVALID_STATE` (BR-13).
- 3c. Chuyển trạng thái sai sơ đồ → `422 INVALID_STATE`.

## Dữ liệu
| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `q` | string |  | Tên sự kiện |
| `categoryId, organiserId` | int |  |  |
| `status` | EventStatus |  |  |
| `from, to` | date (giờ VN) |  | Lọc theo `startAt` |
| `sort` | string |  | `startAt`, `name`, `createdAt` |

## Giao diện (web)
- Trang: `/admin/events`, chi tiết `/admin/events/:id` (dùng chung component với Organiser).

## API
Số `#` là số endpoint trong [`api-contract.md`](../../api-contract.md).
- #16 `GET /events`
- #17 `GET /events/{id}`
- #19 `PUT /events/{id}`
- #20 `DELETE /events/{id}`
- #21 `POST /events/{id}/status`
- #22 `GET /events/{id}/status-history`

### Mẫu JSON
- #16 `GET /events?organiserId=3&status=Draft&sort=-createdAt`: Admin thấy mọi trạng thái, lọc được `organiserId`. Response như [FR-PA-02](FR-PA-02-danh-sach-su-kien.md#mẫu-json). Organiser nhận sự kiện của mình (mọi trạng thái) và sự kiện công khai của người khác; `organiserId` bị bỏ qua.
- #17, #19: mẫu ở [FR-PA-03](FR-PA-03-chi-tiet-su-kien.md#mẫu-json) và [FR-OR-01](FR-OR-01-xem-va-sua-su-kien.md#mẫu-json); Admin gửi thêm `"organiserId": 4` trong #19 để đổi Organiser.
- #20 `DELETE /events/5` (Admin): `204`, không có body. Sự kiện không ở `Draft`:
  ```json
  { "status": 422, "code": "INVALID_STATE", "title": "Chỉ xóa được sự kiện ở trạng thái Draft. Sự kiện đã công bố chỉ có thể hủy.", "errors": null }
  ```
- #21, #22: mẫu ở [FR-OR-02](FR-OR-02-doi-trang-thai-su-kien.md#mẫu-json).

## Tiêu chí chấp nhận
- [ ] Given sự kiện `Published`, When Admin xóa, Then `422`
- [ ] Given sự kiện `Draft` có 2 phiên, When xóa, Then sự kiện và phiên đều mất (BR-13)
- [ ] Given Admin đổi Organiser, Then Organiser cũ không còn thấy sự kiện
