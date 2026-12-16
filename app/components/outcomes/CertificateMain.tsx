import { Link, useNavigation } from "react-router";
import outcomes from "../../i18n/messages/outcomes";
import { useT } from "../../i18n/useT";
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
  const t = useT(outcomes);
  if (navigation.location && navigation.location.pathname !== "/certificates/" + certificate.id) {
    return <p role="status">{t.loadingPage}</p>;
  }
  return (
    <div className="oc-certificate-page">
      <div className="oc-print-controls">
        <Link to={back} className="mg-link">
          {t.back}
        </Link>
        <button type="button" className="mg-btn mg-primary" onClick={() => window.print()}>
          {t.print}
        </button>
      </div>
      <article className="oc-certificate">
        <p className="oc-issuer">{certificate.organisation}</p>
        <h1>{t.certificateOfParticipation}</h1>
        <p>{t.certifies}</p>
        <p className="oc-recipient">{certificate.fullName}</p>
        <p>{t.participatedIn}</p>
        <p className="oc-event-name">{certificate.eventName}</p>
        <p>
          {displayDate(certificate.startAt)} – {displayDate(certificate.endAt)} (VN)
        </p>
        <footer>
          <span>
            {t.certificateNumber} <strong>{certificate.number}</strong>
          </span>
          <span>
            {t.issuedOn} {displayDate(certificate.issuedAt)} (VN)
          </span>
        </footer>
      </article>
    </div>
  );
}
