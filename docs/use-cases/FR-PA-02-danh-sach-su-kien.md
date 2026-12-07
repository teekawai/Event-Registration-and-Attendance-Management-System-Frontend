# FR-PA-02: Danh sách sự kiện

- **Actor:** Khách, Participant (mọi role đều xem được)
- **Tiền điều kiện:** Không cần đăng nhập.
- **Quy tắc liên quan:** [BR-15](../01-business-rules.md)
- **Quyền:** Public (chỉ sự kiện công khai). Xem [ma trận quyền](../00-overview.md#7-ma-trận-phân-quyền).

## Luồng chính
1. Người dùng mở trang Sự kiện.
2. Hệ thống hiện sự kiện ở `Published`, `RegistrationClosed`, `Completed`: tên, loại, đơn vị tổ chức, thời gian, số chỗ còn.
3. Tìm theo tên; lọc theo loại, khoảng ngày; sắp xếp; phân trang.
4. Bấm 1 sự kiện → FR-PA-03.

## Luồng thay thế / lỗi
- 2a. Không có kết quả → "Không tìm thấy sự kiện".

## Dữ liệu
| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `q` | string |  | Tên sự kiện |
| `categoryId` | int |  |  |
| `from, to` | date (giờ VN) |  | Lọc theo `startAt` |
| `sort` | string |  | `startAt`, `name`, `createdAt` |

## Giao diện (web)
- Trang: `/events` (trang chủ công khai).

## API
Số `#` là số endpoint trong [`api-contract.md`](../../api-contract.md).
- #16 `GET /events`
- #7 `GET /categories`

## Tiêu chí chấp nhận
- [ ] Given sự kiện `Draft` và `Cancelled`, Then khách không thấy trong danh sách
- [ ] Given khách gọi `GET /events?status=Draft`, Then vẫn chỉ nhận sự kiện công khai
