import { registrationStatuses, type RegistrationStatus } from "../../registration/contracts";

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
  return (
    <span className={"mg-badge mg-reg-" + status}>
      {registrationStatuses[status]}
      {status === "Waitlisted" && position ? ` · ${short ? "" : "số "}${position}` : ""}
    </span>
  );
}
