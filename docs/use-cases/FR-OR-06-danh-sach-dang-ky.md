# FR-OR-06: Danh sách đăng ký

- **Actor:** Organiser, Admin (Staff dùng qua FR-ST-02, Speaker qua FR-SP-02)
- **Tiền điều kiện:** Sự kiện thuộc Organiser này.
- **Quy tắc liên quan:** [BR-04](../01-business-rules.md), [BR-24](../01-business-rules.md)
- **Quyền:** Admin, Organiser own, Staff own (sự kiện được gán), Speaker own (phiên được gán). Xem [ma trận quyền](../00-overview.md#7-ma-trận-phân-quyền-đề-xuất).

## Luồng chính
1. Organiser mở tab Đăng ký, chọn 1 phiên.
2. Hệ thống hiện danh sách lượt đăng ký: mã, họ tên, email, trạng thái, thời điểm đăng ký, check-in.
3. Tìm theo tên/email/mã; lọc theo trạng thái; sắp xếp; phân trang.
4. Bấm 1 dòng → FR-OR-07.

## Luồng thay thế / lỗi
- 1a. Phiên của sự kiện khác → `403`.

## Dữ liệu
| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `q` | string |  | Tên, email hoặc mã đăng ký |
| `status` | RegistrationStatus |  |  |
| `sort` | string |  | `registeredAt`, `fullName`, `checkInAt` |

## Giao diện (web)
- Tab "Đăng ký" trong `/organiser/events/:id`, dropdown chọn phiên.

## API
Số `#` là số endpoint trong [`api-contract.md`](../../api-contract.md).
- #38 `GET /sessions/{sessionId}/registrations`

### Mẫu JSON
#38 `GET /sessions/12/registrations?q=K7M2&sort=registeredAt&page=1&pageSize=20` (Admin, Organiser chủ sự kiện, Staff của sự kiện, Speaker của phiên). Mặc định `sort=registeredAt`. Staff không truyền `status` thì chỉ thấy `Confirmed`, `Attended`, `Absent` (FR-ST-02). Response `200`:
```json
{
  "items": [
    {
      "id": 345,
      "code": "K7M2QX9A",
      "participantId": 41,
      "fullName": "Nguyễn Văn An",
      "email": "an.nguyen@example.com",
      "status": "Confirmed",
      "waitlistPosition": null,
      "source": "Web",
      "registeredAt": "2026-12-10T02:15:00+00:00",
      "checkInAt": null
    }
  ],
  "page": 1,
  "pageSize": 20,
  "totalCount": 1,
  "totalPages": 1
}
```
Lỗi: phiên của sự kiện khác, hoặc phiên không được gán → `403`; phiên không tồn tại → `404`; `sort` sai → `400`.

## Tiêu chí chấp nhận
- [ ] Given tìm "K7M2", Then thấy lượt có mã `K7M2QX9A`
- [ ] Given lọc `Waitlisted`, Then mỗi dòng có `waitlistPosition`
