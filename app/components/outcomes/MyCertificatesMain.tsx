import { Link } from "react-router";
import { displayDate } from "../../management/contracts";
import type { Certificate } from "../../outcomes/contracts";
import { PageHeading } from "../sharedcomponents/ManagementUI";
import RefreshButton from "../sharedcomponents/RefreshButton";

export default function MyCertificatesMain({ certificates }: { certificates: Certificate[] }) {
  return (
    <>
      <PageHeading title="Chứng nhận của tôi" action={<RefreshButton />} />
      {certificates.length ? (
        <ul className="oc-results">
          {certificates.map((item) => (
            <li key={item.id} className="mg-card oc-line">
              <div>
                <h2>{item.eventName}</h2>
                <Link className="mg-link" to={"/certificates/" + item.id}>
                  {item.number}
                </Link>
                <p>Ngày cấp {displayDate(item.issuedAt)} (VN)</p>
              </div>
              <Link className="mg-btn mg-primary" to={"/certificates/" + item.id}>
                Xem chứng nhận
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mg-card">Bạn chưa có chứng nhận nào.</p>
      )}
    </>
  );
}
