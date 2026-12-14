# FR-ST-01: Xem phiên

- **Actor:** Staff
- **Tiền điều kiện:** Đăng nhập Staff, đã được gán vào ≥ 1 sự kiện.
- **Quy tắc liên quan:** [BR-04](../01-business-rules.md)
- **Quyền:** Staff own (sự kiện được gán qua `event_staff`). Xem [ma trận quyền](../00-overview.md#7-ma-trận-phân-quyền-đề-xuất).

## Luồng chính
1. Staff mở trang Phiên điểm danh.
2. Hệ thống hiện các phiên của các sự kiện được gán: phiên đang diễn ra lên đầu, rồi phiên sắp tới, cuối cùng là phiên đã qua.
3. Mỗi phiên có số có mặt / vắng / chưa điểm danh (FR-ST-05).
4. Bấm 1 phiên → FR-ST-02.

## Luồng thay thế / lỗi
- 2a. Chưa được gán sự kiện nào → "Bạn chưa được gán vào sự kiện nào".

## Dữ liệu
Không có dữ liệu nhập.

## Giao diện (web)
- Trang: `/staff/sessions` (dùng được trên điện thoại, NFR-09).

## API
Số `#` là số endpoint trong [`api-contract.md`](../../api-contract.md).
- #33 `GET /me/staff-sessions`

#33 `GET /me/staff-sessions` (Staff): phiên của các sự kiện được gán; đang diễn ra trước, rồi sắp tới (gần nhất trước), cuối cùng đã qua (mới qua trước). Số đếm để hiện thẻ có mặt / vắng / chưa điểm danh (`confirmed`).
```json
[
  {
    "sessionId": 12,
    "sessionTitle": "AI trong giáo dục",
    "startAt": "2026-12-20T01:00:00Z",
    "endAt": "2026-12-20T03:00:00Z",
    "eventId": 5,
    "eventName": "Hội thảo AI 2026",
    "eventStatus": "Published",
    "venueId": 3,
    "venueName": "Hội trường A",
    "capacity": 120,
    "confirmed": 7,
    "attended": 90,
    "absent": 0
  }
]
```
Chưa được gán sự kiện nào (2a): `[]`. Không có role Staff: `403`.

## Tiêu chí chấp nhận
- [ ] Given phiên A đang diễn ra, B ngày mai, C hôm qua, Then thứ tự A, B, C
- [ ] Given Staff bị gỡ khỏi sự kiện, Then không còn thấy phiên của sự kiện đó
