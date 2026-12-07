# FR-SP-01: Phiên của tôi

- **Actor:** Speaker
- **Tiền điều kiện:** Đăng nhập Speaker.
- **Quy tắc liên quan:** [BR-04](../01-business-rules.md)
- **Quyền:** Speaker (phiên được gán qua `session_speakers`). Xem [ma trận quyền](../00-overview.md#7-ma-trận-phân-quyền).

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

## Tiêu chí chấp nhận
- [ ] Given Speaker được gán 2 phiên ở 2 sự kiện, Then thấy cả 2
