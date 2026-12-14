# SEvent – Đặc tả báo cáo và dashboard

> Phiên bản 1.0, ngày 07/12/2026. Chi tiết của [BR file mục 10](01-business-rules.md#10-báo-cáo-và-dashboard-đề-xuất), dùng cho FR-AD-08, FR-AD-09, FR-OR-16, FR-OR-17 và endpoint #53–#56 ([`api-contract.md`](../api-contract.md)).
> Khi file này và BR file mục 10 lệch nhau, BR file thắng; sửa lại file này.
> *(đề xuất)*: quy tắc mình tự chọn, nhóm chưa xác nhận. Ba điểm đã chốt 07/12 (Tuấn): chứng nhận tính theo sự kiện, trend lấy mọi trạng thái, tỷ lệ trả số thập phân 0–1.

## 1. Phạm vi dữ liệu

Mọi số liệu tính trên một tập **phiên trong phạm vi** rồi lấy các lượt đăng ký của các phiên đó. Một phiên thuộc phạm vi khi thỏa **tất cả**:

1. Sự kiện của phiên ở trạng thái `Published`, `RegistrationClosed` hoặc `Completed` (bỏ `Draft`, `Cancelled`).
2. Ngày bắt đầu phiên theo giờ Việt Nam nằm trong `[from, to]`, gồm cả 2 đầu. Giờ Việt Nam là UTC+7 cố định (không có giờ mùa hè), nên điều kiện tương đương:
   `start_at >= from 00:00+07:00` và `start_at < (to + 1 ngày) 00:00+07:00`.
3. Lọc thêm nếu có tham số: `categoryId` (loại của sự kiện), `eventId`, `sessionId`. Các bộ lọc kết hợp bằng AND; `sessionId` không thuộc `eventId` thì kết quả rỗng, không lỗi. *(đề xuất)*
4. Người gọi chỉ có role Organiser (không có Admin): chỉ sự kiện có `organiser_id` = mình (BR-04).

Loại sự kiện, địa điểm đã xóa mềm vẫn được tính (BR file mục 10). Lượt đăng ký được tính theo phiên, không theo `registered_at`: lượt đăng ký từ trước `from` của một phiên trong khoảng vẫn được tính.

## 2. Tham số và quyền

| Tham số | Mặc định | Ràng buộc |
|---|---|---|
| `from`, `to` | `to` = hôm nay (giờ VN, lấy từ `TimeProvider`), `from` = `to` − 89 ngày (90 ngày gồm cả 2 đầu) *(đề xuất)* | `yyyy-MM-dd`; `from > to` → `400 VALIDATION_FAILED` *(đề xuất)* |
| `categoryId`, `eventId`, `sessionId` | không lọc | |
| `groupBy` | `session` nếu có `eventId`, ngược lại `category` (FR-AD-08 bước 1, FR-OR-16 bước 1) | `category`, `event`, `session`; giá trị khác → `400` |
| `groupId`, `status` | — | Chỉ ở #55, xem mục 5 |
| `format` | — | Chỉ ở #56: `csv` hoặc `xml`, giá trị khác → `400` (FR-AD-09 2a) |

Quyền (ma trận quyền dòng "Dashboard, xuất báo cáo"):

- Có role Admin: toàn hệ thống, `eventId` không bắt buộc. `eventId` không tồn tại → `404`.
- Chỉ có role Organiser: bắt buộc `eventId` (thiếu → `400 VALIDATION_FAILED`); sự kiện không tồn tại → `404`; sự kiện của Organiser khác → `403` (FR-OR-16 1a).
- Role khác → `403`.

## 3. KPI

Ký hiệu: `C, W, X, A, B` = số lượt `Confirmed`, `Waitlisted`, `Cancelled`, `Attended`, `Absent` trong phạm vi; `N = C + W + X + A + B`; `Cap` = tổng `capacity` của **các phiên trong phạm vi**, kể cả phiên chưa có lượt nào.

| KPI | Trường JSON | Công thức | Mẫu số 0 |
|---|---|---|---|
| Tổng lượt đăng ký | `totalRegistrations` | `N − X` | — |
| Tỷ lệ có mặt | `attendanceRate` | `A / (A + B)` | `null` |
| Tỷ lệ hủy | `cancellationRate` | `X / N` | `null` |
| Tỷ lệ lấp đầy | `fillRate` | `(C + A + B) / Cap` | `null` |
| Nhu cầu vượt | `waitlisted` | `W` | — |
| Điểm đánh giá TB | `averageRating` | trung bình `feedbacks.rating` của các lượt trong phạm vi | `null` khi chưa có đánh giá (BR-32) |
| Số vắng mặt | `absent` | `B` | — |
| Chứng nhận đã cấp | `certificatesIssued` | số chứng nhận của các sự kiện có ≥ 1 phiên trong phạm vi (chốt 07/12) | — |

Đặt tên trường JSON là *(đề xuất)*; chốt khi viết JSON mẫu (#81) và cài đặt #86.

Làm tròn:
- Tỷ lệ là số thập phân 0–1, làm tròn **4 chữ số** (`0.8571`), FE nhân 100 khi hiển thị (chốt 07/12). Điểm TB làm tròn 2 chữ số (BR-32).
- Làm tròn kiểu "nửa xa số 0" như `ROUND` của SQL Server. C# phải gọi `Math.Round(x, 4, MidpointRounding.AwayFromZero)`; mặc định của `Math.Round` là làm tròn về số chẵn, sẽ lệch với SQL đối chiếu ở các giá trị đúng giữa.
- Tỷ lệ lấp đầy có thể > 1 nếu Organiser giảm `capacity` sau khi đã đủ chỗ; không cắt về 1. *(đề xuất)*
- Tỷ lệ của nhóm/tổng tính lại từ số đếm, **không** lấy trung bình các tỷ lệ con. Điểm TB cũng vậy: trung bình trên mọi đánh giá, không trung bình các điểm TB phiên.

## 4. Bảng tổng hợp và biểu đồ

### 4.1 Summary (#53)
- `kpis`: 8 KPI ở mục 3 tính trên **toàn bộ** phạm vi.
- `rows`: mỗi dòng 1 nhóm theo `groupBy`, gồm `groupId`, `groupName` (tên loại / tên sự kiện / tiêu đề phiên), 5 số đếm theo trạng thái (`confirmed`, `waitlisted`, `cancelled`, `attended`, `absent`, dùng cho biểu đồ cột chồng và drill-down), `capacity` và 8 KPI tính trên phạm vi của nhóm.
- Chỉ có dòng cho nhóm có ≥ 1 phiên trong phạm vi; phiên chưa có lượt đăng ký vẫn tạo dòng (số đếm 0, góp `capacity`).
- `groupBy=session`: `certificatesIssued` của từng dòng là `null` vì chứng nhận gắn với sự kiện, không chia được cho phiên; KPI tổng vẫn có số (chốt 07/12).
- Thứ tự dòng: `groupName` A→Z; riêng `session` theo `startAt` tăng dần. *(đề xuất)* SQL ở mục 6 chỉ sắp theo tên, đối chiếu theo `groupId`.
- Không có phiên nào trong phạm vi: `rows: []`, các số đếm 0, tỷ lệ và điểm TB `null` (FR-AD-08 2a, 2b).

### 4.2 Trend (#54)
- Lấy **mọi** lượt đăng ký của các phiên trong phạm vi, kể cả `Cancelled` (lúc tạo vẫn là một lượt đăng ký mới; chốt 07/12).
- Đếm theo ngày `registered_at` đổi sang giờ VN. Ngày có thể nằm trước `from` (đăng ký sớm cho phiên trong khoảng).
- Chỉ trả ngày có ≥ 1 lượt, sắp tăng dần theo ngày: `[{ "date": "2026-11-01", "count": 2 }]`. FE tự điền 0 cho ngày trống. *(đề xuất)*
- Tổng `count` của trend = `N` của summary (dùng để tự kiểm tra).

### 4.3 Drill-down (#55)
- Cùng tham số lọc với #53, thêm `groupBy` + `groupId` (một dòng của bảng) và `status` (một cột trạng thái). Không có `groupId` = toàn phạm vi; không có `status` = mọi trạng thái trừ `Cancelled` (khớp ô "Tổng lượt đăng ký"). `status` sai enum → `400`.
- Chỉ các ô **số đếm** bấm được (5 trạng thái và tổng lượt); ô tỷ lệ, điểm TB, chứng nhận không có drill-down, vì BR file mục 10 định nghĩa drill-down theo "bộ lọc + nhóm + trạng thái".
- Phân trang theo NFR-07; `totalCount` phải **bằng đúng** con số đã bấm (FR-AD-08, FR-OR-16).
- Mỗi dòng gồm `id` (để mở #39), `code`, `status`, `registeredAt`, `sessionId`, `sessionTitle`, `eventId`, `eventName`, `participantName`, `participantEmail`; sắp theo `registeredAt` tăng dần (chốt 10/12).

### 4.4 Export (#56)
- Xuất đúng `rows` của #53 với cùng tham số (FR-AD-09); không có dòng KPI tổng. *(đề xuất)*
- Tên file `sevent-report-{from}-{to}.{csv|xml}`, `from`/`to` dạng `yyyy-MM-dd` sau khi áp mặc định.
- CSV: UTF-8 có BOM, dấu phẩy, dòng đầu là tiêu đề tiếng Việt theo thứ tự: `Nhóm, Đã xác nhận, Chờ, Đã hủy, Có mặt, Vắng, Sức chứa, Tổng lượt đăng ký, Tỷ lệ có mặt, Tỷ lệ hủy, Tỷ lệ lấp đầy, Điểm đánh giá TB, Chứng nhận đã cấp`. Ô `null` để trống. Tỷ lệ ghi số thập phân như JSON (`0.75`), dấu chấm thập phân. *(đề xuất)*
- XML (chốt 10/12, không có XSD công bố như #52): gốc `<report from="…" to="…" groupBy="category|event|session">`, mỗi dòng bảng là 1 `<row>` với phần tử con cùng tên trường JSON của `rows` (`groupId`, `groupName`, 5 số đếm, `capacity`, `totalRegistrations`, 3 tỷ lệ, `averageRating`, `certificatesIssued`). Ô `null` thì bỏ phần tử. Ví dụ:
  ```xml
  <report from="2026-11-01" to="2026-11-30" groupBy="category">
    <row>
      <groupId>2</groupId>
      <groupName>Ngày hội việc làm</groupName>
      <confirmed>2</confirmed>
      <waitlisted>0</waitlisted>
      <cancelled>1</cancelled>
      <attended>0</attended>
      <absent>0</absent>
      <capacity>3</capacity>
      <totalRegistrations>2</totalRegistrations>
      <cancellationRate>0.3333</cancellationRate>
      <fillRate>0.6667</fillRate>
      <certificatesIssued>0</certificatesIssued>
    </row>
  </report>
  ```

## 5. Tóm tắt lỗi

| Tình huống | Kết quả |
|---|---|
| `from > to`, `groupBy`/`status`/`format` sai, Organiser thiếu `eventId` | `400 VALIDATION_FAILED` |
| `eventId` không tồn tại | `404 NOT_FOUND` |
| Organiser gửi `eventId` của người khác | `403 FORBIDDEN` |
| Staff, Speaker, Participant gọi | `403 FORBIDDEN` |

## 6. SQL đối chiếu

Dùng để so số của API với DB (SQL Server). Chạy bằng `sqlcmd -I` (cần `QUOTED_IDENTIFIER ON`). Đổi giá trị ở khối `DECLARE` cho khớp tham số đã gọi API; `@organiserId` = id Organiser khi người gọi chỉ có role Organiser, `NULL` khi là Admin.

### 6.1 Summary: KPI tổng và từng dòng

`@groupBy = 'all'` cho KPI tổng (`kpis`), `'category'`/`'event'`/`'session'` cho `rows`.

```sql
DECLARE @from date = '2026-11-01', @to date = '2026-11-30';
DECLARE @categoryId int = NULL, @eventId int = NULL, @sessionId int = NULL, @organiserId int = NULL;
DECLARE @groupBy varchar(10) = 'category';

WITH s AS (
    SELECT
        CASE @groupBy WHEN 'category' THEN c.id WHEN 'event' THEN e.id WHEN 'session' THEN ss.id ELSE 0 END AS group_id,
        CASE @groupBy WHEN 'category' THEN c.name WHEN 'event' THEN e.name WHEN 'session' THEN ss.title ELSE N'Tổng' END AS group_name,
        ss.id AS session_id, ss.capacity, e.id AS event_id
    FROM sessions ss
    JOIN events e ON e.id = ss.event_id
    JOIN categories c ON c.id = e.category_id
    WHERE e.status IN ('Published', 'RegistrationClosed', 'Completed')
      AND ss.start_at >= TODATETIMEOFFSET(CAST(@from AS datetime2), '+07:00')
      AND ss.start_at < TODATETIMEOFFSET(DATEADD(day, 1, CAST(@to AS datetime2)), '+07:00')
      AND (@categoryId IS NULL OR e.category_id = @categoryId)
      AND (@eventId IS NULL OR e.id = @eventId)
      AND (@sessionId IS NULL OR ss.id = @sessionId)
      AND (@organiserId IS NULL OR e.organiser_id = @organiserId)
),
g AS (
    SELECT group_id, MAX(group_name) AS group_name, SUM(capacity) AS capacity FROM s GROUP BY group_id
),
r AS (
    SELECT s.group_id, r.id, r.status FROM s JOIN registrations r ON r.session_id = s.session_id
),
cnt AS (
    SELECT group_id,
        SUM(CASE WHEN status = 'Confirmed' THEN 1 ELSE 0 END) AS confirmed,
        SUM(CASE WHEN status = 'Waitlisted' THEN 1 ELSE 0 END) AS waitlisted,
        SUM(CASE WHEN status = 'Cancelled' THEN 1 ELSE 0 END) AS cancelled,
        SUM(CASE WHEN status = 'Attended' THEN 1 ELSE 0 END) AS attended,
        SUM(CASE WHEN status = 'Absent' THEN 1 ELSE 0 END) AS absent,
        COUNT(*) AS total_all
    FROM r GROUP BY group_id
),
fb AS (
    SELECT r.group_id, AVG(CAST(f.rating AS decimal(9, 4))) AS avg_rating
    FROM r JOIN feedbacks f ON f.registration_id = r.id GROUP BY r.group_id
),
cert AS (
    SELECT ge.group_id, COUNT(*) AS certificates
    FROM (SELECT DISTINCT group_id, event_id FROM s) ge
    JOIN certificates ct ON ct.event_id = ge.event_id
    GROUP BY ge.group_id
),
x AS (
    SELECT g.group_id, g.group_name, g.capacity,
        ISNULL(cnt.confirmed, 0) AS confirmed, ISNULL(cnt.waitlisted, 0) AS waitlisted,
        ISNULL(cnt.cancelled, 0) AS cancelled, ISNULL(cnt.attended, 0) AS attended,
        ISNULL(cnt.absent, 0) AS absent, ISNULL(cnt.total_all, 0) AS total_all,
        fb.avg_rating, ISNULL(cert.certificates, 0) AS certificates
    FROM g
    LEFT JOIN cnt ON cnt.group_id = g.group_id
    LEFT JOIN fb ON fb.group_id = g.group_id
    LEFT JOIN cert ON cert.group_id = g.group_id
)
SELECT group_id, group_name, confirmed, waitlisted, cancelled, attended, absent, capacity,
    total_all - cancelled AS total_registrations,
    CAST(ROUND(CAST(attended AS decimal(18, 6)) / NULLIF(attended + absent, 0), 4) AS decimal(9, 4)) AS attendance_rate,
    CAST(ROUND(CAST(cancelled AS decimal(18, 6)) / NULLIF(total_all, 0), 4) AS decimal(9, 4)) AS cancellation_rate,
    CAST(ROUND(CAST(confirmed + attended + absent AS decimal(18, 6)) / NULLIF(capacity, 0), 4) AS decimal(9, 4)) AS fill_rate,
    CAST(ROUND(avg_rating, 2) AS decimal(9, 2)) AS average_rating,
    CASE WHEN @groupBy = 'session' THEN NULL ELSE certificates END AS certificates_issued
FROM x
ORDER BY group_name;
```

### 6.2 Trend

```sql
DECLARE @from date = '2026-11-01', @to date = '2026-11-30';
DECLARE @categoryId int = NULL, @eventId int = NULL, @sessionId int = NULL, @organiserId int = NULL;

SELECT CAST(SWITCHOFFSET(r.registered_at, '+07:00') AS date) AS [date], COUNT(*) AS [count]
FROM registrations r
JOIN sessions ss ON ss.id = r.session_id
JOIN events e ON e.id = ss.event_id
WHERE e.status IN ('Published', 'RegistrationClosed', 'Completed')
  AND ss.start_at >= TODATETIMEOFFSET(CAST(@from AS datetime2), '+07:00')
  AND ss.start_at < TODATETIMEOFFSET(DATEADD(day, 1, CAST(@to AS datetime2)), '+07:00')
  AND (@categoryId IS NULL OR e.category_id = @categoryId)
  AND (@eventId IS NULL OR e.id = @eventId)
  AND (@sessionId IS NULL OR ss.id = @sessionId)
  AND (@organiserId IS NULL OR e.organiser_id = @organiserId)
GROUP BY CAST(SWITCHOFFSET(r.registered_at, '+07:00') AS date)
ORDER BY [date];
```

### 6.3 Drill-down: số dòng phải bằng `totalCount`

```sql
DECLARE @from date = '2026-11-01', @to date = '2026-11-30';
DECLARE @categoryId int = NULL, @eventId int = NULL, @sessionId int = NULL, @organiserId int = NULL;
DECLARE @groupBy varchar(10) = 'category', @groupId int = 1, @status varchar(20) = 'Absent';

SELECT r.code, r.status, r.registered_at, ss.title AS session_title, e.name AS event_name
FROM registrations r
JOIN sessions ss ON ss.id = r.session_id
JOIN events e ON e.id = ss.event_id
WHERE e.status IN ('Published', 'RegistrationClosed', 'Completed')
  AND ss.start_at >= TODATETIMEOFFSET(CAST(@from AS datetime2), '+07:00')
  AND ss.start_at < TODATETIMEOFFSET(DATEADD(day, 1, CAST(@to AS datetime2)), '+07:00')
  AND (@categoryId IS NULL OR e.category_id = @categoryId)
  AND (@eventId IS NULL OR e.id = @eventId)
  AND (@sessionId IS NULL OR ss.id = @sessionId)
  AND (@organiserId IS NULL OR e.organiser_id = @organiserId)
  AND (@groupId IS NULL OR @groupId = CASE @groupBy WHEN 'category' THEN e.category_id WHEN 'event' THEN e.id ELSE ss.id END)
  AND ((@status IS NULL AND r.status <> 'Cancelled') OR r.status = @status)
ORDER BY r.registered_at;
```

## 7. Ví dụ tính tay

Dữ liệu: [`../database/report-example-data.sql`](https://github.com/teekawai/Event-Registration-and-Attendance-Management-System-Backend/blob/main/doc/database/report-example-data.sql) (chạy trên DB trống). Bộ lọc `from = 2026-11-01`, `to = 2026-11-30`, Admin.

| Phiên | Sự kiện (loại, trạng thái) | Bắt đầu (giờ VN) | Capacity | Lượt đăng ký | Trong phạm vi? |
|---|---|---|---|---|---|
| 1 AI cơ bản | Hội thảo AI (Hội thảo, `Completed`) | 10/11 09:00 | 4 | 3 `Attended`, 1 `Absent`, 1 `Cancelled`, 1 `Waitlisted` | Có |
| 2 AI nâng cao | Hội thảo AI | **01/12 00:30** | 3 | 1 `Confirmed` | Không: sau `to` theo giờ VN (UTC vẫn là 30/11) |
| 3 Gặp nhà tuyển dụng | Ngày hội việc làm 2026 (Ngày hội việc làm, `Published`) | **01/11 00:00** | 3 | 2 `Confirmed`, 1 `Cancelled` | Có: đúng biên `from` (UTC là 31/10) |
| 4 | Hội thảo đã hủy (Hội thảo, `Cancelled`) | 15/11 09:00 | 5 | 2 `Cancelled` | Không: sự kiện `Cancelled` |

Đánh giá: 3 lượt `Attended` của phiên 1 chấm 5, 4, 4. Chứng nhận: sự kiện Hội thảo AI cấp 3.

**`groupBy=category`:**

| Nhóm | C | W | X | A | B | Cap | Tổng lượt | Có mặt | Hủy | Lấp đầy | Điểm TB | Chứng nhận |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Hội thảo | 0 | 1 | 1 | 3 | 1 | 4 | 6 − 1 = 5 | 3/4 = 0.7500 | 1/6 = 0.1667 | 4/4 = 1.0000 | 13/3 = 4.33 | 3 |
| Ngày hội việc làm | 2 | 0 | 1 | 0 | 0 | 3 | 3 − 1 = 2 | 0/0 → `null` | 1/3 = 0.3333 | 2/3 = 0.6667 | `null` | 0 |
| **KPI tổng** | 2 | 1 | 2 | 3 | 1 | 7 | 9 − 2 = 7 | 3/4 = 0.7500 | 2/9 = 0.2222 | 6/7 = 0.8571 | 4.33 | 3 |

Chứng nhận của dòng Hội thảo vẫn là 3 dù phiên 2 của sự kiện nằm ngoài khoảng: sự kiện có ít nhất 1 phiên (phiên 1) trong phạm vi.

**Trend** (9 lượt của phiên 1 và 3, kể cả `Cancelled`; tổng = `N` = 9):

| Ngày (giờ VN) | Số lượt | Ghi chú |
|---|---|---|
| 2026-10-20 | 2 | Trước `from` nhưng phiên 3 trong khoảng |
| 2026-10-25 | 1 | Lượt `Cancelled` vẫn tính |
| 2026-11-01 | 2 | Lượt 2 lúc 23:30 giờ VN (16:30 UTC) |
| 2026-11-02 | 2 | Lượt 3 lúc 00:30 giờ VN (vẫn là 01/11 theo UTC) |
| 2026-11-03 | 2 | |

**Drill-down:** nhóm Hội thảo + `Absent` → 1 dòng (`AAAAAAA3`); nhóm Hội thảo không có `status` → 5 dòng; toàn phạm vi + `Waitlisted` → 1 dòng.

**Organiser:** Organiser 1, `eventId=1`, `groupBy=session` (mặc định) → 1 dòng "AI cơ bản" (phiên 2 ngoài khoảng), `certificatesIssued` của dòng là `null`, KPI tổng `certificatesIssued = 3`. Organiser 1 gửi `eventId=2` → `403`.

Các số trên đã được chạy lại bằng SQL ở mục 6 trên SQL Server với dữ liệu ví dụ, khớp từng ô. Test của #86 nên dùng chính bộ dữ liệu và kết quả này.
