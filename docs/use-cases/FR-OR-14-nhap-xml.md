# FR-OR-14: Nhập XML

- **Actor:** Organiser, Admin
- **Tiền điều kiện:** Sự kiện thuộc Organiser này, ở `Published` hoặc `RegistrationClosed`.
- **Quy tắc liên quan:** [BR-22](../01-business-rules.md), [BR-50](../01-business-rules.md), [BR-52](../01-business-rules.md), [BR-53](../01-business-rules.md), [BR-54](../01-business-rules.md), [BR-55](../01-business-rules.md), [BR-56](../01-business-rules.md)
- **Quyền:** Organiser own (sự kiện có `organiser_id` = mình), Admin. Xem [ma trận quyền](../00-overview.md#7-ma-trận-phân-quyền-đề-xuất).

## Luồng chính
1. Organiser mở tab XML, có thể tải file XSD mẫu.
2. Chọn file và bấm "Nhập".
3. BE kiểm tra bước 1: cú pháp + XSD, gom mọi lỗi.
4. BE kiểm tra bước 2: nghiệp vụ (BR-53…BR-55) trên toàn file, gom mọi lỗi.
5. Không lỗi → ghi toàn bộ trong 1 transaction (`source = XmlImport`, email mới tạo tài khoản Participant **chưa kích hoạt**, BR-54), trả số lượt đã nhập, số tài khoản tạo mới và danh sách `{ email, activationCode }` của các tài khoản này (hiện một lần để Organiser báo từng người, BR-08).

## Luồng thay thế / lỗi
- 2a. File > 2 MB, > 2000 dòng hoặc không phải XML → `400 XML_INVALID`, `stage: Schema`, 1 lỗi `line: 0` (BR-56).
- 3a. Lỗi XSD → `400 XML_INVALID`, `stage: Schema`, danh sách lỗi theo dòng/cột/trường; **không ghi gì**, không chạy bước 2.
- 4a. Lỗi nghiệp vụ → `400 XML_INVALID`, `stage: Business`; **không ghi gì**.
- File có DTD/external entity → bị từ chối, không đọc entity (chống XXE).

## Dữ liệu
| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `file` | multipart file | ✓ | XML theo `registrations.xsd`, ≤ 2 MB, ≤ 2000 dòng `<registration>` |
| `email, fullName, phone` | string | ✓ (trừ phone) | Như BR-06; email của tài khoản `Admin`/`Organiser` là lỗi (BR-54) |
| `categoryName, eventId, sessionId, sessionStartAt` |  | ✓ | Phải khớp DB (BR-53) |
| `status` | string | ✓ | Chỉ `Confirmed` hoặc `Waitlisted` (BR-54) |

## Giao diện (web)
- Tab "XML": nút tải XSD, ô chọn file, bảng lỗi (dòng, cột, trường, thông báo) khi bị từ chối.

## API
Số `#` là số endpoint trong [`api-contract.md`](../../api-contract.md).
- #51 `POST /events/{eventId}/registrations/import`
- #52 `GET /xml/registrations.xsd`

#51 `POST /events/5/registrations/import` (Organiser chủ sự kiện, Admin), `multipart/form-data`, trường `file`. File cùng định dạng #50 (FR-OR-13); `sessionStartAt` so theo thời điểm nên ghi `+07:00` hay `Z` đều được. `200 OK`:
```json
{
  "imported": 25,
  "createdAccounts": 3,
  "activationCodes": [
    { "email": "lan.pham@example.com", "activationCode": "K7QM2XPA" }
  ]
}
```
Dòng `Waitlisted` được ghi là `Confirmed` nếu phiên còn chỗ **sau khi trừ mọi dòng `Confirmed` trong file** (BR-22 mục 5, chốt 10/12); các dòng `Waitlisted` lấp chỗ còn lại theo thứ tự trong file, hết chỗ thì giữ `Waitlisted`. Dòng `Waitlisted` không bao giờ chiếm chỗ của dòng `Confirmed`. Dòng `Confirmed` làm vượt sức chứa vẫn là lỗi (BR-55). Lượt nhập có `source = XmlImport`, lịch sử `null → Confirmed/Waitlisted` với người nhập và ghi chú "Nhập từ file XML". Thứ tự dòng trong file là thứ tự danh sách chờ.

Lỗi XSD (3a), không ghi gì:
```json
{
  "status": 400,
  "code": "XML_INVALID",
  "title": "File XML không đúng định dạng, không có dòng nào được nhập.",
  "stage": "Schema",
  "errors": {
    "rows[1].email": ["Dòng 3: Email không hợp lệ (tối đa 255 ký tự)."],
    "rows[2].status": ["Dòng 4: Trạng thái chỉ nhận Confirmed, Waitlisted, Cancelled, Attended, Absent."]
  },
  "xmlErrors": [
    { "line": 3, "column": 45, "row": 1, "field": "email", "message": "Email không hợp lệ (tối đa 255 ký tự)." },
    { "line": 4, "column": 260, "row": 2, "field": "status", "message": "Trạng thái chỉ nhận Confirmed, Waitlisted, Cancelled, Attended, Absent." }
  ]
}
```
Lỗi nghiệp vụ (4a): cùng dạng, `stage: "Business"`, ví dụ `rows[25].email`: "Dòng 27: Người này đã có lượt đăng ký còn hiệu lực ở phiên này." File quá 2 MB, quá 2000 dòng, không phải XML hoặc có DTD (2a): `stage: "Schema"`, 1 lỗi `line: 0`, key `file`. Sự kiện không ở `Published`/`RegistrationClosed` là lỗi nghiệp vụ `file` (BR-55). Thiếu `file`: `400 VALIDATION_FAILED`.

#52 `GET /xml/registrations.xsd` (Admin, Organiser): file XSD, `Content-Type: application/xml`.

## Tiêu chí chấp nhận
- [ ] Given file có 2 lỗi XSD và 1 lỗi nghiệp vụ, When nhập, Then trả 2 lỗi `stage: Schema`, DB không đổi
- [ ] Given file hợp lệ trừ dòng cuối trùng email + phiên với dòng đầu, When nhập, Then `400`, không dòng nào được ghi (no partial update)
- [ ] Given file có `<!DOCTYPE` với external entity, When nhập, Then bị từ chối và không đọc file ngoài
- [ ] Given file hợp lệ 25 dòng với 3 email mới, Then `imported = 25`, `createdAccounts = 3`, dashboard tăng 25 (kịch bản demo)
