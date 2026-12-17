# SEvent – Quy tắc nghiệp vụ (BR)

> Phiên bản 1.1, ngày 06/12/2026. Phần chung (phạm vi, role, thuật ngữ, ma trận quyền) ở [`00-overview.md`](00-overview.md).
> *(đề xuất)*: quy tắc mình tự chọn, nhóm chưa xác nhận. **CHƯA CHỐT**: chưa có quyết định.
> Mã BR không bao giờ đánh lại số. Bỏ một quy tắc thì ghi "(đã bỏ)" chứ không xóa dòng, để code/test/commit cũ vẫn tra được.

| Mục | Nhóm | Mã |
|---|---|---|
| 1 | [Tài khoản và phân quyền](#1-tài-khoản-và-phân-quyền) | BR-01…08 |
| 2 | [Sự kiện](#2-sự-kiện) | BR-10…16 |
| 3 | [Phiên](#3-phiên) | BR-17…21 |
| 4 | [Đăng ký và danh sách chờ](#4-đăng-ký-và-danh-sách-chờ) | BR-22…27 |
| 5 | [Điểm danh](#5-điểm-danh) | BR-28…30 |
| 6 | [Đánh giá](#6-đánh-giá) | BR-31…32 |
| 7 | [Chứng nhận](#7-chứng-nhận) | BR-33…36 |
| 8 | [Dữ liệu danh mục](#8-dữ-liệu-danh-mục) | BR-40…41 |
| 9 | [Nhập/xuất XML](#9-nhậpxuất-xml) | BR-50…56 |
| 10 | [Báo cáo và dashboard](#10-báo-cáo-và-dashboard-đề-xuất) | (công thức KPI) |

---

## 1. Tài khoản và phân quyền
- **BR-01** Email là tên đăng nhập của mọi tài khoản (mọi role). Email không phân biệt hoa thường, được chuẩn hóa về chữ thường trước khi lưu và so sánh, và **duy nhất toàn hệ thống**. Với tài khoản Staff/Speaker, Organiser nhập email như các tài khoản khác (ví dụ `staff1@example.com`), không có mã riêng của Organiser.
- **BR-02** Đăng nhập sai email hoặc mật khẩu đều trả cùng một thông báo "Email hoặc mật khẩu không đúng" (không tiết lộ email có tồn tại hay không).
- **BR-03** Xác thực bằng **JWT stateless kèm refresh token**, server không lưu phiên. Access token chứa `sub` (user id), `email`, `name`, `role`. Khi access token hết hạn, FE dùng refresh token để xin access token mới (`POST /auth/refresh`, #3a). Thời hạn: access token **15 phút**, refresh token **7 ngày** (chốt 07/12). Refresh **chỉ cấp access token mới** (role đọc lại từ DB), không cấp refresh token mới (không xoay vòng: không lưu trạng thái thì xoay vòng chỉ kéo dài hạn vô thời hạn); refresh token hết hạn thì người dùng đăng nhập lại. Hệ quả của thiết kế stateless: token không thu hồi được trước khi hết hạn, nên access token để ngắn; đăng xuất chỉ xóa token phía FE.
- **BR-04** Mọi quyền được kiểm tra ở BE theo 2 lớp: (1) role ([ma trận quyền](00-overview.md#7-ma-trận-phân-quyền-đề-xuất)); (2) quyền sở hữu: Organiser chỉ thao tác sự kiện của mình, Staff chỉ sự kiện được gán, Speaker chỉ phiên được gán, Participant chỉ dữ liệu của mình. Không có quyền sở hữu thì trả `403`; tài nguyên không tồn tại thì `404`. Admin vượt qua kiểm tra sở hữu.
- **BR-05** Mật khẩu 8–64 ký tự, có ít nhất 1 chữ cái và 1 chữ số; lưu bằng BCrypt. *(đề xuất)*
- **BR-06** Họ tên 2–100 ký tự. SĐT (nếu có) 9–15 chữ số, được phép có dấu `+` ở đầu. Tên đơn vị tối đa 200 ký tự. *(đề xuất)*
- **BR-07** Organiser (hoặc Admin) gán Staff vào sự kiện / Speaker vào phiên bằng email. Email đã là tài khoản cá nhân thì gán luôn, thêm role `Staff`/`Speaker` nếu chưa có, **không sửa hồ sơ**. Email chưa có tài khoản thì tạo tài khoản cá nhân **chưa kích hoạt** với họ tên (bắt buộc), SĐT, đơn vị do Organiser nhập, role `Participant` + `Staff`/`Speaker`; Organiser **không đặt mật khẩu** (A4) mà nhận **mã kích hoạt** (BR-08) để báo cho người đó. Tài khoản đã có nhưng chưa kích hoạt cũng được cấp mã mới khi gán. Email thuộc tài khoản `Admin`/`Organiser` → `409`. Gán trùng → `409`. Gỡ chỉ xóa phân công, không xóa tài khoản, không bỏ role. Organiser nào cũng gán được bất kỳ tài khoản cá nhân nào (chốt 07/12, thay quy tắc "thuộc Organiser đã tạo" ngày 06/12).
- **BR-08** Mã kích hoạt (A4): 8 ký tự ngẫu nhiên từ bảng `ABCDEFGHJKLMNPQRSTUVWXYZ23456789` (như BR-26), chỉ lưu hash BCrypt (`users.activation_code_hash`), trả nguyên văn **một lần** trong response tạo/gán. Mỗi lần Organiser/Admin gán một tài khoản **chưa kích hoạt** (FR-OR-04/05) BE sinh mã mới thay mã cũ (dùng khi người đó làm mất mã); nhập XML trả mã cho các tài khoản vừa tạo (FR-OR-14). Kích hoạt (FR-PA-01) bắt buộc đúng mã; thiếu/sai → `400 VALIDATION_FAILED` ở trường `activationCode`. Kích hoạt xong thì xóa mã (dùng 1 lần).

## 2. Sự kiện

Sơ đồ trạng thái sự kiện:
```
            ┌────────── Cancelled ◄─────────┬──────────────┐
            │                               │              │
 [tạo] ─► Draft ──► Published ──► RegistrationClosed ──► Completed
```
| Từ | Sang | Điều kiện |
|---|---|---|
| Draft | Published | Có ít nhất 1 phiên; `registration_deadline` còn ở tương lai. *(đề xuất)* |
| Published | RegistrationClosed | Bất kỳ lúc nào. |
| RegistrationClosed | Completed | Thời điểm hiện tại ≥ `end_at` của sự kiện. Tự chốt điểm danh: mọi lượt `Confirmed` còn lại chuyển `Absent` (BR-29). |
| Draft, Published, RegistrationClosed | Cancelled | Bắt buộc nhập lý do (`note`). |

Mọi chuyển trạng thái khác (ví dụ `Published → Draft`, `Completed → bất kỳ`) đều bị từ chối với `422 INVALID_STATE`.

- **BR-10** Thời gian: `start_at < end_at`; `registration_deadline ≤ start_at`. Khi tạo mới, `start_at` phải ở tương lai.
- **BR-11** Chỉ sửa thông tin sự kiện khi trạng thái là `Draft` hoặc `Published`. Ở cả `Draft` và `Published`, không được đổi `start_at`/`end_at` làm cho phiên nào nằm ngoài khoảng thời gian sự kiện (BR-18; chốt 07/12).
- **BR-12** (đã bỏ) Không còn ngưỡng tỷ lệ tham dự. Điều kiện nhận chứng nhận xem BR-34.
- **BR-13** Chỉ xóa (cứng) sự kiện ở trạng thái `Draft`; xóa kèm các phiên và gán Staff/Speaker. Sự kiện đã công bố chỉ có thể `Cancelled`. *(đề xuất)*
- **BR-14** Mọi lần đổi trạng thái sự kiện (kể cả lúc tạo: `null → Draft`) ghi 1 dòng vào `event_status_history` với người đổi, thời điểm, ghi chú. Đổi trạng thái và ghi lịch sử nằm trong cùng 1 transaction.
- **BR-15** Sự kiện công khai (khách và Participant xem được) là sự kiện ở `Published`, `RegistrationClosed`, `Completed`. `Draft` và `Cancelled` không công khai. Riêng Participant vẫn thấy sự kiện `Cancelled` trong "Đăng ký của tôi".
- **BR-16** Khi sự kiện chuyển sang `Cancelled`: mọi lượt đăng ký `Confirmed`/`Waitlisted` của sự kiện chuyển sang `Cancelled` (ghi lịch sử, `changed_by` = người hủy sự kiện, note = "Sự kiện bị hủy"), trong cùng transaction. *(đề xuất)*

## 3. Phiên
- **BR-17** Chỉ thêm/sửa/xóa phiên khi sự kiện ở `Draft` hoặc `Published`.
- **BR-18** `start_at < end_at`, và phiên nằm trọn trong khoảng `[start_at, end_at]` của sự kiện.
- **BR-19** `capacity ≥ 1` và `≤ venues.capacity` của địa điểm đã chọn. Hai phiên (của bất kỳ sự kiện nào chưa `Cancelled`) không được trùng giờ ở cùng địa điểm; hai khoảng `[a, b)` và `[c, d)` trùng nhau khi `a < d` và `c < b`. *(đề xuất)*
- **BR-20** Khi giảm `capacity`, giá trị mới không được nhỏ hơn số lượt `Confirmed` + `Attended` hiện có. Khi tăng `capacity`, tự động đẩy người trong danh sách chờ lên theo BR-23.
- **BR-21** Chỉ xóa phiên khi phiên chưa có lượt đăng ký nào (kể cả đã hủy). Nếu đã có thì báo lỗi `409`.

## 4. Đăng ký và danh sách chờ

Sơ đồ trạng thái lượt đăng ký:
```
               ┌─────────► Cancelled ◄──────┐
               │                            │
 [đăng ký] ─► Waitlisted ──(BR-23)──► Confirmed ──► Attended
                                            │          ▲
                                            └──► Absent┘ (BR-30)
```

- **BR-22** Điều kiện đăng ký phiên (FR-PA-04), kiểm tra theo thứ tự, lỗi đầu tiên gặp được trả về:
  1. Sự kiện ở trạng thái `Published`.
  2. Thời điểm hiện tại < `registration_deadline` và < `start_at` của phiên.
  3. Người dùng chưa có lượt đăng ký **còn hiệu lực** (khác `Cancelled`) ở phiên này. (Chặn đăng ký trùng; DB có unique index hỗ trợ.)
  4. Người dùng không có lượt `Confirmed`/`Waitlisted` ở phiên khác **trùng giờ** (theo công thức ở BR-19), kể cả phiên của sự kiện khác. Chỉ kiểm tra lúc đăng ký: Organiser đổi giờ phiên có thể làm phát sinh trùng (đánh đổi có chủ ý, xem FR-OR-03 mục 2f). *(đề xuất)*
  5. Còn chỗ (`Confirmed + Attended < capacity`) thì trạng thái `Confirmed`; hết chỗ thì `Waitlisted`. Danh sách chờ không giới hạn. *(đề xuất)*

  Thao tác chạy trong 1 transaction có khóa hàng của phiên (`SELECT … FOR UPDATE`) để 2 người không cùng lấy chỗ cuối. Hủy rồi đăng ký lại phiên đó được, khi đó tạo lượt đăng ký **mới** và xếp cuối danh sách chờ nếu hết chỗ.
- **BR-23** **Tự động đẩy danh sách chờ:** mỗi khi một chỗ được giải phóng (lượt `Confirmed` bị hủy, hoặc tăng `capacity`), lượt `Waitlisted` có `registered_at` sớm nhất chuyển sang `Confirmed`, lặp lại đến khi hết chỗ hoặc hết người chờ. Chỉ đẩy khi sự kiện còn `Published` hoặc `RegistrationClosed` và phiên chưa bắt đầu. Lịch sử ghi `changed_by = null` (hệ thống), note = "Tự động xác nhận từ danh sách chờ".
- **BR-24** Số thứ tự chờ của một lượt = số lượt `Waitlisted` cùng phiên có `registered_at` sớm hơn + 1. Không lưu, tính khi đọc.
- **BR-25** Hủy đăng ký (FR-PA-05): chỉ chủ lượt đăng ký, chỉ khi trạng thái `Confirmed` hoặc `Waitlisted`, và trước `start_at` của phiên. Hủy không xóa bản ghi. *(đề xuất)*
- **BR-26** Mã đăng ký gồm 8 ký tự ngẫu nhiên từ bảng `ABCDEFGHJKLMNPQRSTUVWXYZ23456789` (bỏ `0 O 1 I` để dễ đọc), duy nhất toàn hệ thống. Không dùng id làm mã.
- **BR-27** Mọi lần đổi trạng thái lượt đăng ký (kể cả lúc tạo: `null → Confirmed/Waitlisted`) ghi 1 dòng vào `registration_status_history`, cùng transaction. Nguồn tạo (`source`) là `Web` hoặc `XmlImport`.

## 5. Điểm danh
- **BR-28** Check-in (FR-ST-03): Staff được gán vào sự kiện nhập mã đăng ký hoặc email của người tham gia **trong phiên đang chọn**. *(đề xuất)*
  - Chỉ check-in được lượt `Confirmed`. Lượt `Waitlisted` hoặc `Cancelled` báo lỗi rõ ràng; lượt `Attended` báo "đã check-in lúc …" (không ghi lại).
  - Cửa sổ check-in: từ 30 phút trước `start_at` đến `end_at` của phiên.
  - Kết quả: trạng thái `Attended`, `check_in_at` = thời điểm hiện tại, lịch sử ghi Staff thực hiện.
  - Staff không check-in (kể cả sửa vắng → có mặt) lượt đăng ký của chính mình → `422 CHECKIN_NOT_ALLOWED`.
- **BR-29** Chốt điểm danh (FR-ST-04): chỉ sau `end_at` của phiên. Mọi lượt `Confirmed` của phiên chuyển sang `Absent` (ghi lịch sử). Bấm lại nhiều lần không gây lỗi (lần sau không còn lượt `Confirmed` nào). Khi sự kiện chuyển sang `Completed`, mọi lượt `Confirmed` còn lại của sự kiện cũng tự chuyển `Absent` (không cần Staff chốt; `changed_by` = người chuyển trạng thái, note = "Tự chốt điểm danh khi hoàn tất sự kiện"), trong cùng transaction với việc đổi trạng thái; lượt `Waitlisted` không đổi. Điều kiện "sau `end_at` của phiên" luôn thỏa vì `Completed` chỉ đạt được từ `end_at` của sự kiện và mọi phiên nằm trong sự kiện (BR-18). *(đề xuất; Tuấn chốt 16/12)*
- **BR-30** Sửa nhầm vắng → có mặt: Staff check-in được lượt `Absent` (chuyển `Absent → Attended`) khi sự kiện chưa `Completed`, bắt buộc nhập ghi chú. Sau khi sự kiện `Completed`, dữ liệu điểm danh bị khóa, kể cả các lượt vừa tự chuyển `Absent` khi hoàn tất sự kiện (BR-29). *(đề xuất)*

## 6. Đánh giá
- **BR-31** Chỉ người có lượt đăng ký `Attended` ở phiên mới gửi được đánh giá, trước khi sự kiện `Cancelled`. Mỗi lượt đăng ký tối đa 1 đánh giá; **không sửa, không xóa**. *(đề xuất)*
- **BR-32** `rating` là số nguyên 1–5, bắt buộc. `comment` tối đa 1000 ký tự, không bắt buộc. Điểm trung bình làm tròn 2 chữ số thập phân; phiên chưa có đánh giá hiển thị "Chưa có đánh giá" (không hiển thị 0). *(đề xuất)*

## 7. Chứng nhận
- **BR-33** (đã bỏ) Tỷ lệ tham dự không còn dùng để xét chứng nhận. Báo cáo vẫn có KPI "Tỷ lệ có mặt" riêng (mục 10).
  ```
  tỷ lệ = số lượt Attended / số lượt (Confirmed + Attended + Absent) × 100
  ```
  tính trên các phiên của sự kiện. Lượt `Waitlisted` (chưa từng được vào) và `Cancelled` **không** tính. Người chỉ có lượt `Waitlisted`/`Cancelled` thì không thuộc danh sách xét. Tỷ lệ không lưu vào DB, tính khi xét.
- **BR-34** Đủ điều kiện nhận chứng nhận khi: sự kiện `Completed` và người đó có ít nhất 1 lượt `Attended`. Sau `Completed` không còn lượt `Confirmed` nào (BR-29). Người chỉ có lượt `Waitlisted`/`Cancelled` không thuộc danh sách xét.
- **BR-35** Cấp chứng nhận (FR-OR-11): chỉ khi sự kiện `Completed`; cấp cho mọi người đủ điều kiện mà chưa có chứng nhận; mỗi người tối đa 1 chứng nhận / sự kiện (DB có unique). Trả về số chứng nhận vừa cấp. Chứng nhận đã cấp không bị thu hồi (FR-OR-12 đã bỏ).
- **BR-36** Trang chứng nhận hiển thị: nội dung "đã tham gia sự kiện", họ tên, tên sự kiện, đơn vị tổ chức, thời gian sự kiện, ngày cấp, số chứng nhận `SEV-{năm}-{id 6 chữ số}` (ví dụ `SEV-2026-000123`). Không hiển thị tỷ lệ tham dự hay số buổi. Chỉ chủ chứng nhận, Organiser của sự kiện và Admin xem được.

## 8. Dữ liệu danh mục
- **BR-40** Tên loại sự kiện (≤100 ký tự) và tên địa điểm (≤150 ký tự) là duy nhất trong các bản ghi chưa xóa, không phân biệt hoa thường. Địa chỉ ≤300 ký tự, sức chứa ≥ 1.
- **BR-41** Xóa loại sự kiện/địa điểm là xóa mềm (`is_deleted = true`). Không cho xóa nếu đang được dùng bởi sự kiện chưa `Completed`/`Cancelled` (lỗi `409`). Bản ghi đã xóa mềm không hiện trong danh sách chọn, nhưng sự kiện cũ vẫn hiển thị đúng tên. *(đề xuất)*

## 9. Nhập/xuất XML
- **BR-50** Định dạng file theo `xml/registrations.xsd` (soạn ở tuần 2). Mỗi phần tử `<registration>` gồm: `email`, `fullName`, `phone` (không bắt buộc), `categoryName`, `eventId`, `sessionId`, `sessionStartAt` (ISO 8601 có múi giờ), `status`. Gốc `<registrations>` có thuộc tính `eventId` và `exportedAt`.
- **BR-51** Xuất (FR-OR-13): mọi lượt đăng ký của sự kiện (mọi trạng thái), sắp theo phiên rồi theo `registered_at`. File xuất ra phải hợp lệ với chính XSD đó.
- **BR-52** Nhập (FR-OR-14) gồm 2 bước, **dừng ngay ở bước có lỗi**: *(đề xuất)*
  1. Kiểm tra cú pháp + XSD (định dạng email, kiểu số, định dạng thời gian, `status` thuộc danh sách cho phép). Gom **tất cả** lỗi, mỗi lỗi có số dòng, tên trường, thông báo.
  2. Kiểm tra nghiệp vụ (BR-53…BR-55) trên toàn file, cũng gom tất cả lỗi.

  Có bất kỳ lỗi nào thì trả `400` với danh sách lỗi và **không ghi gì vào DB**. Không lỗi thì ghi toàn bộ trong 1 transaction và trả số lượt đã tạo.
- **BR-53** `eventId` của từng dòng và của gốc phải trùng với sự kiện đang nhập; `sessionId` phải thuộc sự kiện đó; `categoryName` và `sessionStartAt` phải khớp với dữ liệu trong DB (dùng để phát hiện file của sự kiện/phiên khác).
- **BR-54** `status` khi nhập chỉ được là `Confirmed` hoặc `Waitlisted`. Email chưa có tài khoản thì tạo tài khoản cá nhân **chưa kích hoạt** role `Participant` với họ tên, SĐT trong file; kết quả nhập trả mã kích hoạt (BR-08) của các tài khoản này để Organiser báo cho từng người; người đó kích hoạt bằng Đăng ký với đúng email + mã (A4). Email thuộc tài khoản `Admin`/`Organiser` là lỗi (A1). Email đã là tài khoản cá nhân thì dùng tài khoản đó, không sửa hồ sơ. *(đề xuất)*
- **BR-55** Áp dụng BR-22 mục 3–5 cho từng dòng, tính cả các dòng phía trên trong cùng file (ví dụ 2 dòng trùng email + phiên là lỗi). Dòng `Confirmed` làm phiên vượt sức chứa là lỗi. Sự kiện phải ở `Published` hoặc `RegistrationClosed` và phiên chưa bắt đầu; **không** kiểm tra hạn đăng ký (Organiser được nhập bổ sung sau hạn). *(đề xuất)*
- **BR-56** File tối đa 2 MB, tối đa 2000 dòng `<registration>`. Tắt DTD/external entity khi đọc XML (chống XXE).

## 10. Báo cáo và dashboard *(đề xuất)*

Phần tối thiểu FE/BE cần thống nhất. Chi tiết công thức, ví dụ tính tay và câu SQL đối chiếu nằm ở [`report-spec.md`](report-spec.md). Dùng cho FR-AD-08, FR-AD-09, FR-OR-16, FR-OR-17.

- **Phạm vi:** Admin xem toàn hệ thống; Organiser chỉ xem sự kiện của mình (cùng API, BE tự lọc).
- **Bộ lọc:** khoảng ngày `from`–`to` (tính theo **ngày bắt đầu của phiên**, giờ Việt Nam, bao gồm cả 2 đầu); chiều nghiệp vụ: loại sự kiện (Admin) hoặc phiên (Organiser). Sự kiện `Draft` và `Cancelled` bị loại khỏi mọi chỉ số; loại/địa điểm đã xóa mềm vẫn được tính. *(đề xuất)*
- **KPI:** *(đề xuất)*

  | KPI | Công thức |
  |---|---|
  | Tổng lượt đăng ký | Số lượt mọi trạng thái trừ `Cancelled` |
  | Tỷ lệ có mặt | `Attended / (Attended + Absent)` |
  | Tỷ lệ hủy | `Cancelled / tổng số lượt (kể cả Cancelled)` |
  | Tỷ lệ lấp đầy | `(Confirmed + Attended + Absent) / tổng capacity các phiên` |
  | Nhu cầu vượt | Số lượt đang `Waitlisted` |
  | Điểm đánh giá TB | Trung bình `rating` |
  | Số vắng mặt (no-show) | Số lượt `Absent` |
  | Chứng nhận đã cấp | Số chứng nhận của các sự kiện trong phạm vi |
- **Bảng tổng hợp:** mỗi dòng 1 nhóm (loại sự kiện hoặc phiên) với các cột KPI ở trên.
- **Biểu đồ:** (1) cột chồng: số lượt theo trạng thái cho từng nhóm; (2) đường: số lượt đăng ký mới theo ngày (`registered_at`) để thấy xu hướng.
- **Drill-down:** bấm một số trong bảng → danh sách lượt đăng ký tạo nên con số đó (cùng bộ lọc + nhóm + trạng thái).
- **Xuất:** đúng bảng tổng hợp đang xem, CSV (UTF-8 có BOM để Excel đọc tiếng Việt) hoặc XML.
