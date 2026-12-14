# FR-OR-07: Chi tiết đăng ký

- **Actor:** Organiser, Admin, Staff (sự kiện được gán), Participant (lượt của mình)
- **Tiền điều kiện:** Có quyền với lượt đăng ký (BR-04).
- **Quy tắc liên quan:** [BR-04](../01-business-rules.md), [BR-27](../01-business-rules.md)
- **Quyền:** Admin, Organiser own, Staff own, Participant own. Xem [ma trận quyền](../00-overview.md#7-ma-trận-phân-quyền-đề-xuất).

## Luồng chính
1. Từ danh sách đăng ký, bấm 1 dòng.
2. Hệ thống hiện thông tin người đăng ký, phiên, sự kiện, mã đăng ký, nguồn (`Web`/`XmlImport`), và lịch sử trạng thái (mới nhất trước, có người đổi và ghi chú).

## Luồng thay thế / lỗi
- 1a. Không có quyền → `403`; không tồn tại → `404`.

## Dữ liệu
Không có dữ liệu nhập.

## Giao diện (web)
- Drawer "Chi tiết đăng ký" mở từ tab Đăng ký.

## API
Số `#` là số endpoint trong [`api-contract.md`](../../api-contract.md).
- #39 `GET /registrations/{id}`

### Mẫu JSON
#39 `GET /registrations/346` (Admin, Organiser chủ sự kiện, Staff của sự kiện, Participant chủ lượt). Lịch sử mới nhất trước; `changedById = null` là hệ thống. Response `200`:
```json
{
  "id": 346,
  "code": "P4TR8WZC",
  "status": "Confirmed",
  "source": "Web",
  "waitlistPosition": null,
  "registeredAt": "2026-12-10T02:20:00+00:00",
  "checkInAt": null,
  "participant": { "id": 42, "fullName": "Trần Thị Bình", "email": "binh.tran@example.com", "phone": null },
  "session": { "id": 12, "title": "Khai mạc", "startAt": "2026-12-20T01:00:00+00:00", "endAt": "2026-12-20T03:00:00+00:00", "venueName": "Hội trường A" },
  "event": { "id": 5, "name": "Workshop AI ứng dụng", "status": "Published" },
  "history": [
    { "fromStatus": "Waitlisted", "toStatus": "Confirmed", "changedAt": "2026-12-11T08:00:00+00:00", "changedById": null, "changedByName": null, "note": "Tự động xác nhận từ danh sách chờ" },
    { "fromStatus": null, "toStatus": "Waitlisted", "changedAt": "2026-12-10T02:20:00+00:00", "changedById": 42, "changedByName": "Trần Thị Bình", "note": null }
  ]
}
```

## Tiêu chí chấp nhận
- [ ] Given lượt được đẩy từ danh sách chờ, Then lịch sử có dòng `Waitlisted → Confirmed`, người đổi "Hệ thống", note "Tự động xác nhận từ danh sách chờ"
- [ ] Given Participant A, When xem lượt của Participant B, Then `403`
