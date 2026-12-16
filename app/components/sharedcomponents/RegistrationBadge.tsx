import publicText from "../../i18n/messages/public";
import { useLang, useT } from "../../i18n/useT";
import { registrationStatusLabels, type RegistrationStatus } from "../../registration/contracts";

// Registration status always carries a text label; the waitlist position comes from the API.
// `short` drops "số" for dense tables (mockup 4: "Đang chờ · 2").
export default function RegistrationBadge({
  status,
  position,
  short,
}: {
  status: RegistrationStatus;
  position?: number;
  short?: boolean;
}) {
  const lang = useLang();
  const t = useT(publicText);
  return (
    <span className={"mg-badge mg-reg-" + status}>
      {registrationStatusLabels[lang][status]}
      {status === "Waitlisted" && position ? ` · ${short ? "" : t.positionPrefix}${position}` : ""}
    </span>
  );
}
