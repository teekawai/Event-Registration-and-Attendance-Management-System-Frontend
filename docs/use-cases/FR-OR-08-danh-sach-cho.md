# FR-OR-08: Danh sách chờ

- **Actor:** Organiser, Admin
- **Tiền điều kiện:** Sự kiện thuộc Organiser này.
- **Quy tắc liên quan:** [BR-23](../01-business-rules.md), [BR-24](../01-business-rules.md)
- **Quyền:** Organiser own (sự kiện có `organiser_id` = mình), Admin. Xem [ma trận quyền](../00-overview.md#7-ma-trận-phân-quyền).

## Luồng chính
1. Organiser mở tab Đăng ký, chọn phiên, bấm "Danh sách chờ".
2. Hệ thống hiện các lượt `Waitlisted` sắp theo số thứ tự chờ (1, 2, 3…), không phân trang.
3. Danh sách chỉ để xem; việc đẩy lên là tự động (BR-23). Không có nút đẩy thủ công (FR-OR-09 đã bỏ).

## Luồng thay thế / lỗi
- 2a. Không có ai chờ → "Danh sách chờ trống".

## Dữ liệu
Không có dữ liệu nhập.

## Giao diện (web)
- Nút/tab "Danh sách chờ" trong tab Đăng ký.

## API
Số `#` là số endpoint trong [`api-contract.md`](../../api-contract.md).
- #40 `GET /sessions/{sessionId}/waitlist`

## Tiêu chí chấp nhận
- [ ] Given 3 người chờ, When người số 1 được đẩy lên, Then người số 2 và 3 thành số 1 và 2 (BR-24 tính khi đọc)
