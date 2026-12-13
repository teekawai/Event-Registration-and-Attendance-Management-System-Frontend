# FR-SP-01: Phiên của tôi

- **Actor:** Speaker
- **Tiền điều kiện:** Đăng nhập Speaker.
- **Quy tắc liên quan:** [BR-04](../01-business-rules.md)
- **Quyền:** Speaker (phiên được gán qua `session_speakers`). Xem [ma trận quyền](../00-overview.md#7-ma-trận-phân-quyền-đề-xuất).

## Luồng chính
1. Speaker mở trang Phiên của tôi.
2. Hệ thống hiện các phiên được gán: tên sự kiện, tiêu đề phiên, giờ, địa điểm, số đăng ký.
3. Bấm 1 phiên → FR-SP-02 / FR-SP-03.

## Luồng thay thế / lỗi
- 2a. Chưa được gán phiên nào → thông báo trống.

## Dữ liệu
Không có dữ liệu nhập.

## Giao diện (web)
- Trang: `/speaker/sessions`.

## API
Số `#` là số endpoint trong [`api-contract.md`](../../api-contract.md).
- #34 `GET /me/speaker-sessions`

#34 `GET /me/speaker-sessions` (Speaker): mảng các phiên được gán, sắp theo `startAt` tăng dần. `registrationCount` là số lượt có chỗ (`Confirmed` + `Attended` + `Absent`), không tính `Waitlisted` và `Cancelled` (chốt 10/12); `eventStatus` để FE đánh dấu sự kiện chưa công bố hoặc đã hủy.
```json
[
  {
    "sessionId": 12,
    "sessionTitle": "AI trong giáo dục",
    "startAt": "2026-12-20T02:00:00Z",
    "endAt": "2026-12-20T03:30:00Z",
    "eventId": 5,
    "eventName": "Hội thảo AI 2026",
    "eventStatus": "Published",
    "venueId": 3,
    "venueName": "Hội trường A",
    "registrationCount": 48
  }
]
```
Chưa được gán phiên nào (2a): `[]`. Không có role Speaker: `403`.

## Tiêu chí chấp nhận
- [ ] Given Speaker được gán 2 phiên ở 2 sự kiện, Then thấy cả 2
