# FR-ST-03: Check-in

- **Actor:** Staff
- **Tiền điều kiện:** 
  - Phiên thuộc sự kiện Staff được gán.
  - Trong cửa sổ check-in: 30 phút trước `startAt` đến `endAt`.
- **Quy tắc liên quan:** [BR-28](../01-business-rules.md), [BR-30](../01-business-rules.md)
- **Quyền:** Staff own (sự kiện được gán qua `event_staff`). Xem [ma trận quyền](../00-overview.md#7-ma-trận-phân-quyền-đề-xuất).

## Luồng chính
1. Staff nhập mã đăng ký hoặc email vào ô check-in và bấm "Check-in".
2. BE tìm lượt đăng ký **trong phiên đang chọn**.
3. Lượt `Confirmed` → `Attended`, `check_in_at` = bây giờ, ghi lịch sử với Staff thực hiện.
4. FE hiện tên người vừa check-in, cập nhật số đếm, xóa ô nhập để quét người tiếp theo.

## Luồng thay thế / lỗi
- 2a. Không tìm thấy lượt trong phiên này → `404`.
- 3a. Ngoài cửa sổ check-in → `422 CHECKIN_NOT_ALLOWED`, `detail` nói rõ.
- 3b. Lượt `Waitlisted`/`Cancelled` → `422 CHECKIN_NOT_ALLOWED` kèm lý do.
- 3c. Lượt đã `Attended` → báo "đã check-in lúc …", không ghi lại.
- 3e. Lượt đăng ký của chính Staff đang thao tác → `422 CHECKIN_NOT_ALLOWED` (BR-28).
- 3d. Lượt `Absent` (sửa nhầm vắng) → bắt buộc nhập ghi chú, chuyển `Absent → Attended`; thiếu ghi chú → `400`. Sự kiện đã `Completed` → `422` (BR-30).

## Dữ liệu
| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `keyword` | string | ✓ | Mã đăng ký 8 ký tự hoặc email |
| `note` | string | Khi `Absent → Attended` |  |

## Giao diện (web)
- Ô nhập + nút lớn ở đầu `/staff/sessions/:id`, dùng tốt trên điện thoại.

## API
Số `#` là số endpoint trong [`api-contract.md`](../../api-contract.md).
- #41 `POST /sessions/{sessionId}/attendance/check-in`

#41 `POST /sessions/12/attendance/check-in` (Staff được gán vào sự kiện). `keyword` là mã đăng ký hoặc email, không phân biệt hoa thường.
```json
{ "keyword": "K7QM2XPA" }
```
`200 OK`:
```json
{ "registrationId": 301, "code": "K7QM2XPA", "participantName": "Nguyễn Văn An", "participantEmail": "an.nguyen@example.com", "status": "Attended", "checkInAt": "2026-12-20T00:42:10Z", "alreadyCheckedIn": false }
```
Đã check-in từ trước (3c): vẫn `200`, `alreadyCheckedIn = true`, `checkInAt` là thời điểm cũ, không ghi lịch sử mới.

Sửa nhầm vắng (3d): `{ "keyword": "K7QM2XPA", "note": "Đến muộn, quên quét mã" }` → `200`, `Absent → Attended`, lịch sử có `note`. Cửa sổ giờ check-in không áp dụng cho ca này (lượt chỉ thành `Absent` sau khi phiên kết thúc); chỉ cần sự kiện chưa `Completed`.

Lỗi:
- Không tìm thấy lượt trong phiên này (2a): `404 NOT_FOUND`.
- Ngoài cửa sổ (3a), lượt `Waitlisted`/`Cancelled` (3b), tự check-in (3e), sự kiện `Completed` (BR-30): `422 CHECKIN_NOT_ALLOWED`, `title` nói rõ lý do.
```json
{ "status": 422, "code": "CHECKIN_NOT_ALLOWED", "title": "Ngoài giờ check-in: chỉ check-in từ 30 phút trước giờ bắt đầu đến khi phiên kết thúc.", "errors": null }
```
- `Absent` thiếu ghi chú (3d): `400 VALIDATION_FAILED`, `errors.note`.
- Không phải Staff của sự kiện: `403 FORBIDDEN`.

## Tiêu chí chấp nhận
- [ ] Given phiên bắt đầu 08:00, When check-in lúc 07:29, Then `422`; lúc 07:30, Then thành công
- [ ] Given mã đúng nhưng thuộc phiên khác, When check-in, Then `404`
- [ ] Given đã check-in, When check-in lại, Then báo thời điểm check-in cũ và không tạo dòng lịch sử mới
- [ ] Given Staff cũng đăng ký phiên này bằng tài khoản của mình, When tự check-in mã của mình, Then `422`
