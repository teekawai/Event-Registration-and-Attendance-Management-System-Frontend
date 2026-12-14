# FR-PA-02: Danh sách sự kiện

- **Actor:** Khách, Participant (mọi role đều xem được)
- **Tiền điều kiện:** Không cần đăng nhập.
- **Quy tắc liên quan:** [BR-15](../01-business-rules.md)
- **Quyền:** Public (chỉ sự kiện công khai). Xem [ma trận quyền](../00-overview.md#7-ma-trận-phân-quyền-đề-xuất).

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

### Mẫu JSON
#16 `GET /events?q=workshop&categoryId=2&from=2026-12-20&to=2026-12-31&sort=startAt&page=1&pageSize=10` (Public). Khách, Participant, Staff, Speaker chỉ nhận sự kiện công khai (BR-15), gửi `status=Draft` cũng vậy. Sắp xếp được: `startAt` (mặc định), `name`, `createdAt`.

Response `200`:
```json
{
  "items": [
    {
      "id": 5,
      "name": "Workshop AI ứng dụng",
      "status": "Published",
      "categoryId": 2,
      "categoryName": "Workshop",
      "organiserId": 3,
      "organiserName": "Trần Thị Bình",
      "organization": "CLB Công nghệ",
      "startAt": "2026-12-20T01:00:00+00:00",
      "endAt": "2026-12-20T09:00:00+00:00",
      "registrationDeadline": "2026-12-19T01:00:00+00:00",
      "sessionCount": 2,
      "availableSeats": 37,
      "createdAt": "2026-12-07T03:00:00+00:00"
    }
  ],
  "page": 1,
  "pageSize": 10,
  "totalCount": 1,
  "totalPages": 1
}
```
Lỗi: `sort=abc` hoặc `pageSize=500` → `400 VALIDATION_FAILED`.

## Tiêu chí chấp nhận
- [ ] Given sự kiện `Draft` và `Cancelled`, Then khách không thấy trong danh sách
- [ ] Given khách gọi `GET /events?status=Draft`, Then vẫn chỉ nhận sự kiện công khai
