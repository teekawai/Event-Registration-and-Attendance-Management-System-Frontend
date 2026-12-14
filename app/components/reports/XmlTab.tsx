import { useEffect, useRef, useState } from "react";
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
  const codes = success?.activationCodes ?? [];
  const [copy, setCopy] = useState<"idle" | "done" | "failed">("idle");
  // Activation codes are shown once (BR-08, FR-OR-14 bước 5) and live only in this component's state.
  const codesShown = codes.length > 0;
  useEffect(() => {
    if (!codesShown) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [codesShown]);
  const discardCodes = () =>
    !codesShown ||
    window.confirm(
      "Mã kích hoạt chỉ hiển thị một lần và sẽ mất khi đổi hoặc bỏ tệp. Bạn đã sao chép hoặc gửi các mã này chưa? Chọn OK để tiếp tục.",
    );
  async function copyCodes() {
    const text = codes.map((item) => [item.email, item.activationCode].join("\t")).join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopy("done");
    } catch {
      setCopy("failed");
    }
  }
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
                  if (!discardCodes()) {
                    // Put the previous file back so the field still matches the result on screen.
                    const keep = new DataTransfer();
                    if (file) keep.items.add(file);
                    e.target.files = keep.files;
                    return;
                  }
                  setFile(e.target.files?.[0]);
                  setCopy("idle");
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
                    if (!discardCodes()) return;
                    if (input.current) input.current.value = "";
                    setFile(undefined);
                    setCopy("idle");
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
          {codesShown && (
            <>
              <p>
                Tài khoản mới chưa kích hoạt. Mã kích hoạt chỉ hiển thị một lần, hãy gửi cho từng
                người để họ đăng ký bằng đúng email và mã.
              </p>
              <div className="mg-table" role="region" tabIndex={0} aria-label="Mã kích hoạt">
                <table>
                  <thead>
                    <tr>
                      <th scope="col">Email</th>
                      <th scope="col">Mã kích hoạt</th>
                    </tr>
                  </thead>
                  <tbody>
                    {codes.map((item) => (
                      <tr key={item.email}>
                        <td>{item.email}</td>
                        <td>
                          <code>{item.activationCode}</code>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="mg-row-actions">
                <button className="mg-btn" type="button" onClick={copyCodes}>
                  Sao chép danh sách mã
                </button>
                {copy === "done" && <span role="status">Đã sao chép email và mã kích hoạt.</span>}
                {copy === "failed" && (
                  <span className="mg-error" role="alert">
                    Không sao chép được. Hãy chọn bảng trên và sao chép thủ công.
                  </span>
                )}
              </div>
            </>
          )}
          <Link
            className="mg-link"
            to="?tab=registrations"
            onClick={(e) => {
              if (!discardCodes()) e.preventDefault();
            }}
          >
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
