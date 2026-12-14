# FR-AD-08: Thống kê toàn hệ thống

- **Actor:** Admin
- **Tiền điều kiện:** 
  - Đăng nhập Admin.
  - Có dữ liệu seed (NFR-08).
- **Quy tắc liên quan:** [Báo cáo và dashboard (BR file mục 10)](../01-business-rules.md#10-báo-cáo-và-dashboard-đề-xuất)
- **Quyền:** Admin (toàn hệ thống). Xem [ma trận quyền](../00-overview.md#7-ma-trận-phân-quyền-đề-xuất).

## Luồng chính
1. Admin mở Dashboard. Mặc định: 90 ngày gần nhất, nhóm theo loại sự kiện.
2. Hệ thống hiện 8 KPI, bảng tổng hợp theo nhóm, biểu đồ cột chồng (lượt theo trạng thái) và biểu đồ đường (đăng ký mới theo ngày).
3. Admin đổi khoảng ngày, loại sự kiện, cách nhóm → mọi thành phần cập nhật.
4. Admin bấm một con số trong bảng → mở danh sách lượt đăng ký tạo nên số đó (drill-down).

## Luồng thay thế / lỗi
- 2a. Mẫu số = 0 → tỷ lệ hiển thị "–" (API trả `null`), không hiển thị 0.
- 2b. Không có dữ liệu trong khoảng lọc → bảng trống và biểu đồ có thông báo "Không có dữ liệu".

## Dữ liệu
| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| `from, to` | date (giờ VN) |  | Theo ngày bắt đầu phiên, gồm 2 đầu; mặc định 90 ngày gần nhất |
| `categoryId` | int |  | Chiều lọc của Admin |
| `eventId` | int | Organiser ✓ | Organiser bắt buộc, phải là sự kiện của mình |
| `sessionId` | int |  | Chiều lọc của Organiser |
| `groupBy` | string |  | `category`, `event`, `session` |

## Giao diện (web)
- Trang: `/admin/dashboard`
- Thẻ KPI ở trên, bộ lọc, bảng tổng hợp, 2 biểu đồ (thư viện chưa chốt), modal drill-down.

## API
Số `#` là số endpoint trong [`api-contract.md`](../../api-contract.md).
- #53 `GET /reports/summary`
- #54 `GET /reports/trend`
- #55 `GET /reports/details`

### Mẫu JSON
Số liệu là ví dụ tính tay ở [report-spec.md mục 7](../report-spec.md#7-ví-dụ-tính-tay). Công thức, mặc định và lỗi: [report-spec.md](../report-spec.md).

#53 `GET /reports/summary?from=2026-11-01&to=2026-11-30&groupBy=category` (Admin). Response `200` (cắt bớt dòng thứ 2):
```json
{
  "kpis": {
    "totalRegistrations": 7,
    "attendanceRate": 0.75,
    "cancellationRate": 0.2222,
    "fillRate": 0.8571,
    "waitlisted": 1,
    "averageRating": 4.33,
    "absent": 1,
    "certificatesIssued": 3
  },
  "rows": [
    {
      "groupId": 1,
      "groupName": "Hội thảo",
      "confirmed": 0,
      "waitlisted": 1,
      "cancelled": 1,
      "attended": 3,
      "absent": 1,
      "capacity": 4,
      "totalRegistrations": 5,
      "attendanceRate": 0.75,
      "cancellationRate": 0.1667,
      "fillRate": 1,
      "averageRating": 4.33,
      "certificatesIssued": 3
    }
  ]
}
```

#54 `GET /reports/trend?from=2026-11-01&to=2026-11-30`. Response `200`:
```json
[
  { "date": "2026-10-20", "count": 2 },
  { "date": "2026-10-25", "count": 1 },
  { "date": "2026-11-01", "count": 2 }
]
```

#55 `GET /reports/details?from=2026-11-01&to=2026-11-30&groupBy=category&groupId=1&status=Absent`. Response `200` (phân trang theo NFR-07):
```json
{
  "items": [
    {
      "id": 3,
      "code": "AAAAAAA3",
      "status": "Absent",
      "registeredAt": "2026-11-01T17:30:00+00:00",
      "sessionId": 1,
      "sessionTitle": "AI cơ bản",
      "eventId": 1,
      "eventName": "Hội thảo AI",
      "participantName": "Người tham gia 3",
      "participantEmail": "p3@example.com"
    }
  ],
  "page": 1,
  "pageSize": 10,
  "totalCount": 1,
  "totalPages": 1
}
```

## Tiêu chí chấp nhận
- [ ] Given bấm số "Absent = 70" của nhóm Ngày hội việc làm, Then danh sách drill-down có đúng 70 dòng (`totalCount` = 70)
- [ ] Given sự kiện `Draft` hoặc `Cancelled` có lượt đăng ký, Then không được tính vào KPI
- [ ] Given Participant đăng ký thêm 1 lượt trong phạm vi lọc, When tải lại dashboard, Then Tổng lượt đăng ký tăng 1 (kịch bản demo)
