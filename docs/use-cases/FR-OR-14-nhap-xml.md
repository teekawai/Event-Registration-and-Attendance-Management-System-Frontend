# FR-OR-14: Nhập XML

- **Actor:** Organiser, Admin
- **Tiền điều kiện:** Sự kiện thuộc Organiser này, ở `Published` hoặc `RegistrationClosed`.
- **Quy tắc liên quan:** [BR-22](../01-business-rules.md), [BR-50](../01-business-rules.md), [BR-52](../01-business-rules.md), [BR-53](../01-business-rules.md), [BR-54](../01-business-rules.md), [BR-55](../01-business-rules.md), [BR-56](../01-business-rules.md)
- **Quyền:** Organiser own (sự kiện có `organiser_id` = mình), Admin. Xem [ma trận quyền](../00-overview.md#7-ma-trận-phân-quyền).

## Luồng chính
1. Organiser mở tab XML, có thể tải file XSD mẫu.
2. Chọn file và bấm "Nhập".
3. BE kiểm tra bước 1: cú pháp + XSD, gom mọi lỗi.
4. BE kiểm tra bước 2: nghiệp vụ (BR-53…BR-55) trên toàn file, gom mọi lỗi.
5. Không lỗi → ghi toàn bộ trong 1 transaction (`source = XmlImport`, tạo tài khoản Participant cho email mới), trả số lượt đã nhập và số tài khoản tạo mới.

## Luồng thay thế / lỗi
- 2a. File > 2 MB, > 2000 dòng hoặc không phải XML → `400 XML_INVALID`, `stage: Schema`, 1 lỗi `line: 0` (BR-56).
- 3a. Lỗi XSD → `400 XML_INVALID`, `stage: Schema`, danh sách lỗi theo dòng/cột/trường; **không ghi gì**, không chạy bước 2.
- 4a. Lỗi nghiệp vụ → `400 XML_INVALID`, `stage: Business`; **không ghi gì**.
- File có DTD/external entity → bị từ chối, không đọc entity (chống XXE).

## Dữ liệu
| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `file` | multipart file | ✓ | XML theo `registrations.xsd`, ≤ 2 MB, ≤ 2000 dòng `<registration>` |
| `email, fullName, phone` | string | ✓ (trừ phone) | Như BR-05/06; email role khác Participant là lỗi |
| `categoryName, eventId, sessionId, sessionStartAt` |  | ✓ | Phải khớp DB (BR-53) |
| `status` | string | ✓ | Chỉ `Confirmed` hoặc `Waitlisted` (BR-54) |

## Giao diện (web)
- Tab "XML": nút tải XSD, ô chọn file, bảng lỗi (dòng, cột, trường, thông báo) khi bị từ chối.

## API
Số `#` là số endpoint trong [`api-contract.md`](../../api-contract.md).
- #51 `POST /events/{eventId}/registrations/import`
- #52 `GET /xml/registrations.xsd`

## Tiêu chí chấp nhận
- [ ] Given file có 2 lỗi XSD và 1 lỗi nghiệp vụ, When nhập, Then trả 2 lỗi `stage: Schema`, DB không đổi
- [ ] Given file hợp lệ trừ dòng cuối trùng email + phiên với dòng đầu, When nhập, Then `400`, không dòng nào được ghi (no partial update)
- [ ] Given file có `<!DOCTYPE` với external entity, When nhập, Then bị từ chối và không đọc file ngoài
- [ ] Given file hợp lệ 25 dòng với 3 email mới, Then `imported = 25`, `createdAccounts = 3`, dashboard tăng 25 (kịch bản demo)
