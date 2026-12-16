# FR-OR-02: Đổi trạng thái sự kiện

- **Actor:** Organiser, Admin
- **Tiền điều kiện:** Sự kiện thuộc Organiser này.
- **Quy tắc liên quan:** [BR-13](../01-business-rules.md), [BR-14](../01-business-rules.md), [BR-15](../01-business-rules.md), [BR-16](../01-business-rules.md), [BR-29](../01-business-rules.md)
- **Quyền:** Organiser own (sự kiện có `organiser_id` = mình), Admin. Xem [ma trận quyền](../00-overview.md#7-ma-trận-phân-quyền-đề-xuất).

## Luồng chính
1. Trên trang sự kiện, hệ thống chỉ hiện các nút chuyển trạng thái hợp lệ theo sơ đồ (BR file mục 2).
2. Organiser bấm nút (ví dụ "Công bố"); với "Hủy sự kiện" phải nhập lý do.
3. BE kiểm tra điều kiện chuyển, đổi trạng thái và ghi `event_status_history` trong 1 transaction (BR-14).
4. Nếu chuyển sang `Cancelled`: mọi lượt `Confirmed`/`Waitlisted` chuyển `Cancelled` trong cùng transaction (BR-16).
5. Nếu chuyển sang `Completed`: mọi lượt `Confirmed` còn lại chuyển `Absent` trong cùng transaction, mỗi lượt 1 dòng lịch sử (`changed_by` = người chuyển, note "Tự chốt điểm danh khi hoàn tất sự kiện"); lượt `Waitlisted` giữ nguyên. Dòng lịch sử sự kiện ghi thêm số lượt đã chốt (BR-29).
6. Organiser xem tab Lịch sử trạng thái (mới nhất trước).

## Luồng thay thế / lỗi
- 3a. `Draft → Published` khi chưa có phiên hoặc hạn đăng ký đã qua → `422 INVALID_STATE`.
- 3b. `RegistrationClosed → Completed` khi chưa tới `endAt` → `422`.
- 3c. Chuyển sai sơ đồ → `422`.
- 2a. `Cancelled` mà thiếu `note` → `400`.

## Dữ liệu
| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `toStatus` | EventStatus | ✓ | Theo sơ đồ |
| `note` | string | Khi `Cancelled` | Lý do |

## Giao diện (web)
- Nút trạng thái ở đầu trang `/organiser/events/:id`, tab "Lịch sử trạng thái".

## API
Số `#` là số endpoint trong [`api-contract.md`](../../api-contract.md).
- #21 `POST /events/{id}/status`
- #22 `GET /events/{id}/status-history`

### Mẫu JSON
#21 `POST /events/5/status` (Organiser chủ sự kiện, Admin). Request:
```json
{ "toStatus": "Cancelled", "note": "Diễn giả chính không tham gia được" }
```
`note` chỉ bắt buộc khi `toStatus` là `Cancelled`. Response `200`: như #17 ([FR-PA-03](FR-PA-03-chi-tiet-su-kien.md#mẫu-json)) với trạng thái mới.

Lỗi:
- Chuyển sai sơ đồ, công bố khi chưa có phiên hoặc hạn đăng ký đã qua, `Completed` trước `endAt` → `422 INVALID_STATE`:
  ```json
  { "status": 422, "code": "INVALID_STATE", "title": "Sự kiện cần ít nhất 1 phiên trước khi công bố.", "errors": null }
  ```
- Hủy thiếu `note` → `400 VALIDATION_FAILED`, `errors.note`.

#22 `GET /events/5/status-history` (Organiser chủ sự kiện, Admin), mới nhất trước. Response `200`:
```json
[
  {
    "id": 9,
    "fromStatus": "Published",
    "toStatus": "Cancelled",
    "changedById": 3,
    "changedByName": "Trần Thị Bình",
    "changedAt": "2026-12-10T02:00:00+00:00",
    "note": "Diễn giả chính không tham gia được"
  },
  {
    "id": 4,
    "fromStatus": null,
    "toStatus": "Draft",
    "changedById": 1,
    "changedByName": "Quản trị viên",
    "changedAt": "2026-12-07T03:00:00+00:00",
    "note": null
  }
]
```

## Tiêu chí chấp nhận
- [ ] Given sự kiện `Draft` không có phiên, When công bố, Then `422`
- [ ] Given sự kiện `Published` có 10 `Confirmed` + 3 `Waitlisted`, When hủy, Then cả 13 lượt thành `Cancelled` và mỗi lượt có 1 dòng lịch sử note "Sự kiện bị hủy"
- [ ] Given sự kiện `RegistrationClosed` đã qua `endAt` còn 3 `Confirmed`, When chuyển `Completed`, Then 3 lượt thành `Absent`, mỗi lượt 1 dòng lịch sử note "Tự chốt điểm danh khi hoàn tất sự kiện" (BR-29)
- [ ] Given sự kiện chuyển `Published`, Then khách thấy sự kiện ở trang công khai (BR-15)
