import { Link } from "react-router";
import common from "../../i18n/messages/common";
import outcomes from "../../i18n/messages/outcomes";
import { useLang } from "../../i18n/useT";
import { displayDate } from "../../management/contracts";
import type { Certificate } from "../../outcomes/contracts";
import { PageHeading } from "../sharedcomponents/ManagementUI";
import RefreshButton from "../sharedcomponents/RefreshButton";

export default function MyCertificatesMain({ certificates }: { certificates: Certificate[] }) {
  const lang = useLang();
  const t = outcomes[lang];
  return (
    <>
      <PageHeading title={common[lang].myCertificates} action={<RefreshButton />} />
      {certificates.length ? (
        <ul className="oc-results">
          {certificates.map((item) => (
            <li key={item.id} className="mg-card oc-line">
              <div>
                <h2>{item.eventName}</h2>
                <Link className="mg-link" to={"/certificates/" + item.id}>
                  {item.number}
                </Link>
                <p>
                  {t.issuedOn} {displayDate(item.issuedAt)} (VN)
                </p>
              </div>
              <Link className="mg-btn mg-primary" to={"/certificates/" + item.id}>
                {t.view}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mg-card">{t.noCertificates}</p>
      )}
    </>
  );
}
