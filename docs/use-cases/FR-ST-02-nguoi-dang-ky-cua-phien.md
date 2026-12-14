# FR-ST-02: Người đăng ký của phiên

- **Actor:** Staff
- **Tiền điều kiện:** Phiên thuộc sự kiện Staff được gán.
- **Quy tắc liên quan:** [BR-04](../01-business-rules.md)
- **Quyền:** Staff own (sự kiện được gán qua `event_staff`). Xem [ma trận quyền](../00-overview.md#7-ma-trận-phân-quyền-đề-xuất).

## Luồng chính
1. Staff mở 1 phiên.
2. Đầu trang: số có mặt / vắng / chưa điểm danh (gộp FR-ST-05) và ô check-in (FR-ST-03).
3. Danh sách lượt `Confirmed`/`Attended`/`Absent`: mã, họ tên, email, trạng thái, giờ check-in. Tìm theo tên/email/mã.

## Luồng thay thế / lỗi
- 1a. Phiên của sự kiện không được gán → `403`.

## Dữ liệu
| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `q` | string |  | Tên/email/mã |
| `status` | RegistrationStatus |  | Mặc định chỉ `Confirmed`, `Attended`, `Absent` |

## Giao diện (web)
- Trang: `/staff/sessions/:id`.

## API
Số `#` là số endpoint trong [`api-contract.md`](../../api-contract.md).
- #38 `GET /sessions/{sessionId}/registrations`
- #43 `GET /sessions/{sessionId}/attendance/summary`

## Tiêu chí chấp nhận
- [ ] Given phiên có lượt `Waitlisted`, Then Staff không thấy lượt đó trong danh sách mặc định
