import { Link, useNavigation } from "react-router";
import { displayDate } from "../../management/contracts";
import type { CertificateDetail } from "../../outcomes/contracts";

export default function CertificateMain({
  certificate,
  back,
}: {
  certificate: CertificateDetail;
  back: string;
}) {
  const navigation = useNavigation();
  if (navigation.location && navigation.location.pathname !== "/certificates/" + certificate.id) {
    return <p role="status">Đang tải trang…</p>;
  }
  return (
    <div className="oc-certificate-page">
      <div className="oc-print-controls">
        <Link to={back} className="mg-link">
          ← Quay lại
        </Link>
        <button type="button" className="mg-btn mg-primary" onClick={() => window.print()}>
          In / Lưu PDF
        </button>
      </div>
      <article className="oc-certificate">
        <p className="oc-issuer">{certificate.organisation}</p>
        <h1>Chứng nhận tham gia</h1>
        <p>Chứng nhận</p>
        <p className="oc-recipient">{certificate.fullName}</p>
        <p>đã tham gia sự kiện</p>
        <p className="oc-event-name">{certificate.eventName}</p>
        <p>
          {displayDate(certificate.startAt)} – {displayDate(certificate.endAt)} (VN)
        </p>
        <footer>
          <span>
            Số chứng nhận <strong>{certificate.number}</strong>
          </span>
          <span>Ngày cấp {displayDate(certificate.issuedAt)} (VN)</span>
        </footer>
      </article>
    </div>
  );
}
