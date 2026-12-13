# FR-AD-01: Danh sách người dùng

- **Actor:** Admin
- **Tiền điều kiện:** Đăng nhập Admin.
- **Quy tắc liên quan:** [BR-04](../01-business-rules.md)
- **Quyền:** Admin. Xem [ma trận quyền](../00-overview.md#7-ma-trận-phân-quyền-đề-xuất).

## Luồng chính
1. Admin mở trang Người dùng.
2. Hệ thống hiện bảng người dùng, mặc định mới tạo trước, 10 dòng/trang (NFR-07).
3. Admin tìm theo tên/email, lọc theo role, sắp xếp theo cột, chuyển trang.

## Luồng thay thế / lỗi
- 3a. `sort` không hỗ trợ → `400`.

## Dữ liệu
| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `q` | string |  | Tìm trong họ tên, email |
| `role` | Role |  | Lọc tài khoản **có** role này (tài khoản nhiều role xuất hiện ở mọi bộ lọc tương ứng) |
| `sort` | string |  | `fullName`, `email`, `createdAt`, thêm `-` để giảm dần |
| `page, pageSize` | int |  | Mặc định 1, 10; tối đa 100 (NFR-07, `api-contract.md` mục 1.5) |

## Giao diện (web)
- Trang: `/admin/users`
- Bảng: họ tên, email, các role, đơn vị, SĐT, đã kích hoạt hay chưa, ngày tạo. Nút "Tạo Organiser" (FR-AD-02).

## API
Số `#` là số endpoint trong [`api-contract.md`](../../api-contract.md).
- #4 `GET /users`

#4 `GET /users?role=Staff&q=hung&sort=-createdAt&page=1&pageSize=10` (Admin). Phân trang theo [api-contract.md mục 1.5](../../api-contract.md#15-phân-trang-sắp-xếp-tìm-kiếm-nfr-07). `q` tìm gần đúng trong `fullName` và `email`; `role` lọc tài khoản có role đó; `sort` theo `fullName`, `email`, `createdAt` (mặc định `-createdAt`). `roles` sắp theo thứ tự Admin, Organiser, Staff, Speaker, Participant; `isActivated = false` là tài khoản chưa kích hoạt (A4).
```json
{
  "items": [
    {
      "id": 21,
      "email": "hung.tran@example.com",
      "fullName": "Trần Hùng",
      "roles": ["Staff", "Participant"],
      "phone": "0901234567",
      "organization": null,
      "isActivated": true,
      "createdAt": "2026-12-08T03:15:00Z"
    }
  ],
  "page": 1,
  "pageSize": 10,
  "totalCount": 1,
  "totalPages": 1
}
```
`sort` không hỗ trợ (3a): `400 VALIDATION_FAILED`, `errors.sort`. Không phải Admin: `403 FORBIDDEN`.

## Tiêu chí chấp nhận
- [ ] Given có 137 người dùng, When mở trang, Then thấy 10 dòng và 14 trang
- [ ] Given lọc role = Staff và q = "hung", Then chỉ thấy Staff có tên/email chứa "hung"
