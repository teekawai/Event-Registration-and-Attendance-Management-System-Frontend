# FR-OR-10: Xét điều kiện chứng nhận

- **Actor:** Organiser, Admin
- **Tiền điều kiện:** Sự kiện thuộc Organiser này. Xem được ở mọi trạng thái; chỉ `Completed` mới có người đủ điều kiện.
- **Quy tắc liên quan:** [BR-34](../01-business-rules.md)
- **Quyền:** Organiser own (sự kiện có `organiser_id` = mình), Admin. Xem [ma trận quyền](../00-overview.md#7-ma-trận-phân-quyền-đề-xuất).

## Luồng chính
1. Organiser mở tab Chứng nhận.
2. Hệ thống hiện mỗi người tham gia của sự kiện (có ít nhất 1 lượt `Confirmed`/`Attended`/`Absent`): số phiên có mặt, đủ/chưa đủ, đã cấp chưa.
3. Đầu trang: số người đủ điều kiện, số đã cấp.
4. Lọc đủ/chưa đủ, tìm theo tên/email, sắp xếp theo tên.

## Luồng thay thế / lỗi
- 2a. Sự kiện chưa `Completed` → mọi dòng `eligible = false` (xem trước), có thông báo "Chỉ xét sau khi sự kiện hoàn thành".

## Dữ liệu
| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `eligible` | bool |  | Bỏ trống = tất cả |
| `q` | string |  | Tên/email |
| `sort` | string |  | `fullName` |

## Giao diện (web)
- Tab "Chứng nhận" trong `/organiser/events/:id`.

## API
Số `#` là số endpoint trong [`api-contract.md`](../../api-contract.md).
- #46 `GET /events/{eventId}/certificates/eligibility`

### Mẫu JSON
#46 `GET /events/5/certificates/eligibility?eligible=true&q=an&sort=fullName&page=1&pageSize=10` (Organiser chủ sự kiện, Admin). `eligibleCount`, `issuedCount` tính trên cả sự kiện, không theo bộ lọc. Sự kiện chưa `Completed` thì mọi dòng `eligible = false` và `eligibleCount = 0`.

Response `200`:
```json
{
  "eventId": 5,
  "eventStatus": "Completed",
  "eligibleCount": 120,
  "issuedCount": 0,
  "items": [
    { "participantId": 12, "fullName": "Nguyễn Văn An", "email": "an.nguyen@example.com", "attendedSessions": 2, "eligible": true, "certificateId": null, "issuedAt": null }
  ],
  "page": 1,
  "pageSize": 10,
  "totalCount": 1,
  "totalPages": 1
}
```
Lỗi: sự kiện của Organiser khác → `403`; không tồn tại → `404`.

## Tiêu chí chấp nhận
- [ ] Given người có 0 lượt `Attended` trong sự kiện `Completed`, Then chưa đủ điều kiện
- [ ] Given người có 1 `Attended` + 1 `Waitlisted`, Then chỉ lượt Attended được tính (Waitlisted không tính, BR-34)
- [ ] Given sự kiện `Completed`, Then không còn lượt `Confirmed` nào; lượt chưa check-in đã tự thành `Absent` và không tính là có mặt (BR-29, BR-34)
