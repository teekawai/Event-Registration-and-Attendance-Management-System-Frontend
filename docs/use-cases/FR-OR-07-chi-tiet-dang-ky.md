# FR-OR-07: Chi tiết đăng ký

- **Actor:** Organiser, Admin, Staff (sự kiện được gán), Participant (lượt của mình)
- **Tiền điều kiện:** Có quyền với lượt đăng ký (BR-04).
- **Quy tắc liên quan:** [BR-04](../01-business-rules.md), [BR-27](../01-business-rules.md)
- **Quyền:** Admin, Organiser own, Staff own, Participant own. Xem [ma trận quyền](../00-overview.md#7-ma-trận-phân-quyền).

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

## Tiêu chí chấp nhận
- [ ] Given lượt được đẩy từ danh sách chờ, Then lịch sử có dòng `Waitlisted → Confirmed`, người đổi "Hệ thống", note "Tự động xác nhận từ danh sách chờ"
- [ ] Given Participant A, When xem lượt của Participant B, Then `403`
