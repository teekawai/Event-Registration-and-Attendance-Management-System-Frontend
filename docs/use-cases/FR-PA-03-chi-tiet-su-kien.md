# FR-PA-03: Chi tiết sự kiện

- **Actor:** Khách, Participant
- **Tiền điều kiện:** Sự kiện công khai (BR-15).
- **Quy tắc liên quan:** [BR-15](../01-business-rules.md)
- **Quyền:** Public (sự kiện công khai). Xem [ma trận quyền](../00-overview.md#7-ma-trận-phân-quyền-đề-xuất).

## Luồng chính
1. Người dùng mở 1 sự kiện.
2. Hệ thống hiện mô tả, loại, đơn vị tổ chức + người liên hệ (họ tên, SĐT, email), thời gian, hạn đăng ký.
3. Danh sách phiên: tiêu đề, giờ, địa điểm, diễn giả, số chỗ còn lại, số người đang chờ.
4. Participant thấy nút "Đăng ký" ở từng phiên (FR-PA-04); khách thấy "Đăng nhập để đăng ký".

## Luồng thay thế / lỗi
- 1a. Sự kiện `Draft`/`Cancelled` hoặc không tồn tại → `404`.
- 4a. Sự kiện không `Published` hoặc đã quá hạn → nút "Đăng ký" bị disable kèm lý do.

## Dữ liệu
Không có dữ liệu nhập.

## Giao diện (web)
- Trang: `/events/:id`.

## API
Số `#` là số endpoint trong [`api-contract.md`](../../api-contract.md).
- #17 `GET /events/{id}`
- #23 `GET /events/{eventId}/sessions`

### Mẫu JSON
#17 `GET /events/5` (Public với sự kiện công khai). Cũng là response của #18, #19, #21. `confirmedCount` = `Confirmed` + `Attended` (chỗ đã chiếm), `availableSeats` = `max(0, capacity − confirmedCount)`.

Response `200`:
```json
{
  "id": 5,
  "name": "Workshop AI ứng dụng",
  "description": "Giới thiệu các ứng dụng AI trong công việc.",
  "status": "Published",
  "categoryId": 2,
  "categoryName": "Workshop",
  "organiser": {
    "id": 3,
    "fullName": "Trần Thị Bình",
    "organization": "CLB Công nghệ",
    "email": "binh.tran@example.com",
    "phone": "0901234567"
  },
  "startAt": "2026-12-20T01:00:00+00:00",
  "endAt": "2026-12-20T09:00:00+00:00",
  "registrationDeadline": "2026-12-19T01:00:00+00:00",
  "createdAt": "2026-12-07T03:00:00+00:00",
  "updatedAt": "2026-12-08T02:00:00+00:00",
  "sessions": [
    {
      "id": 11,
      "title": "AI cho người mới",
      "startAt": "2026-12-20T01:00:00+00:00",
      "endAt": "2026-12-20T03:00:00+00:00",
      "venueId": 1,
      "venueName": "Hội trường A",
      "capacity": 100,
      "confirmedCount": 98,
      "waitlistCount": 0,
      "availableSeats": 2,
      "speakers": ["Lê Văn Cường"]
    }
  ]
}
```
Lỗi: sự kiện `Draft`/`Cancelled` hoặc không tồn tại → `404 NOT_FOUND`; Organiser mở sự kiện chưa công khai của người khác → `403 FORBIDDEN`.

## Tiêu chí chấp nhận
- [ ] Given phiên capacity 100, 98 chỗ đã chiếm, Then hiện "Còn 2 chỗ"
- [ ] Given phiên hết chỗ, Then nút đổi thành "Vào danh sách chờ"
