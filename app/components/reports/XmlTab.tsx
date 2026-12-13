import { useRef, useState } from "react";
import { Link, useFetcher } from "react-router";
import { statuses, type Status } from "../../management/contracts";
import { canImportXml, maxXmlBytes, type XmlResult } from "../../reports/contracts";
import DownloadButtons from "./DownloadButtons";
import "../../assets/reports.css";

export default function XmlTab({ event }: { event: { id: number; name: string; status: Status } }) {
  const fetcher = useFetcher<XmlResult | { uncertain?: boolean; message: string }>();
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File>();
  const valid = !!file && /\.xml$/i.test(file.name) && file.size > 0 && file.size <= maxXmlBytes;
  const busy = fetcher.state !== "idle";
  const result = fetcher.data;
  const error = result && "stage" in result ? result : undefined;
  const uncertain = result && "uncertain" in result && result.uncertain;
  const success = result && "imported" in result ? result : undefined;
  const permitted = canImportXml(event.status);
  return (
    <section>
      <h2>XML</h2>
      <p className="mg-hint">
        {event.name} · {statuses[event.status]}
      </p>
      <div className="rp-xml">
        <section className="mg-card rp-stack">
          <h2>Xuất danh sách đăng ký</h2>
          <p>Tệp gồm tất cả lượt đăng ký của sự kiện, kể cả lượt có mặt, vắng và đã hủy.</p>
          <DownloadButtons
            links={[
              {
                label: "Xuất danh sách đăng ký",
                href: "/report-files/registrations?eventId=" + event.id,
              },
            ]}
            errorText="Chưa thể xuất danh sách đăng ký."
          />
        </section>
        <section className="mg-card rp-stack">
          <h2>Nhập danh sách đăng ký</h2>
          <DownloadButtons
            links={[{ label: "Tải XSD", href: "/report-files/schema" }]}
            errorText="Chưa thể tải XSD."
          />
          <p>Chỉ nhập lượt Đã xác nhận hoặc Đang chờ. Tệp XML tối đa 2 MB và 2.000 lượt.</p>
          {!permitted && (
            <p className="mg-hint">Chỉ nhập khi sự kiện đã công bố hoặc đã đóng đăng ký.</p>
          )}
          <fetcher.Form
            method="post"
            encType="multipart/form-data"
            action={"/report-import/" + event.id}
            className="rp-stack"
            onSubmit={(e) => {
              if (!permitted || !valid || busy || uncertain || success) e.preventDefault();
            }}
          >
            <label className="mg-field">
              <span>Tệp XML</span>
              <input
                ref={input}
                name="file"
                type="file"
                accept=".xml,text/xml,application/xml"
                disabled={busy || !!uncertain}
                onChange={(e) => {
                  setFile(e.target.files?.[0]);
                  fetcher.reset();
                }}
              />
            </label>
            {file && (
              <div className="mg-row-actions">
                <span>
                  {file.name} · {new Intl.NumberFormat("vi-VN").format(file.size)} byte
                </span>
                <button
                  className="mg-btn"
                  disabled={busy || !!uncertain}
                  type="button"
                  onClick={() => {
                    if (input.current) input.current.value = "";
                    setFile(undefined);
                    fetcher.reset();
                  }}
                >
                  Bỏ tệp
                </button>
              </div>
            )}
            {file && !valid && (
              <p className="mg-error" role="alert">
                Chọn tệp XML có dung lượng từ 1 byte đến 2 MB.
              </p>
            )}
            <div>
              <button
                className="mg-btn mg-primary"
                type="submit"
                disabled={!permitted || !valid || busy || !!uncertain || !!success}
              >
                {busy ? "Đang kiểm tra tệp…" : "Nhập"}
              </button>
            </div>
          </fetcher.Form>
        </section>
      </div>
      {result && "message" in result && (
        <p className="mg-error" role="alert">
          {result.message}
        </p>
      )}
      {uncertain && (
        <Link reloadDocument className="mg-btn" to="?tab=registrations">
          Tải lại danh sách và kiểm tra kết quả
        </Link>
      )}
      {success && (
        <section className="mg-card rp-stack" role="status">
          <h2>Đã nhập {success.imported} lượt đăng ký</h2>
          <p>Đã tạo {success.createdAccounts} tài khoản Participant.</p>
          <Link className="mg-link" to="?tab=registrations">
            Xem danh sách đăng ký
          </Link>
        </section>
      )}
      {error && (
        <section className="mg-card rp-stack" role="alert">
          <h2>{error.stage === "Schema" ? "Lỗi cấu trúc XML" : "Lỗi nghiệp vụ"}</h2>
          <p>Tệp bị từ chối. Chưa ghi lượt đăng ký nào.</p>
          <div className="mg-table rp-errors">
            <table>
              <thead>
                <tr>
                  <th>Dòng</th>
                  <th>Cột</th>
                  <th>Trường</th>
                  <th>Thông báo</th>
                </tr>
              </thead>
              <tbody>
                {error.errors.map((item, index) => (
                  <tr key={index}>
                    <td>{item.line || "Toàn tệp"}</td>
                    <td>{item.column || "—"}</td>
                    <td>{item.field}</td>
                    <td>{item.message}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </section>
  );
}
