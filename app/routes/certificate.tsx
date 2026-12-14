import { data, isRouteErrorResponse, Link } from "react-router";
import { currentSession, requireRole, rolesOf } from "../auth/session.server";
import CertificateMain from "../components/outcomes/CertificateMain";
import RouteError from "../components/sharedcomponents/RouteError";
import { ManagementError } from "../management/contracts";
import { noStore } from "../management/route.server";
import { outcomesGateway } from "../outcomes/gateway.server";
import type { Route } from "./+types/certificate";

export const headers = noStore;
export const meta = ({ loaderData }: Route.MetaArgs) => [
  { title: loaderData ? loaderData.certificate.number + " | SEvent" : "Chứng nhận | SEvent" },
];

export async function loader({ request, url, params }: Route.LoaderArgs) {
  const session = await currentSession(request);
  const actor = session.user ?? (await requireRole(request, url, "Participant"));
  try {
    const certificate = await outcomesGateway(actor, request).certificate(
      Number(params.certificateId),
    );
    const roles = rolesOf(actor);
    const back = roles.includes("Admin")
      ? "/admin/events"
      : roles.includes("Organiser")
        ? "/organiser/events"
        : "/me/certificates";
    return { certificate, back };
  } catch (error) {
    if (error instanceof ManagementError)
      throw data({ message: error.message }, { status: error.status });
    throw error;
  }
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  if (isRouteErrorResponse(error) && error.status === 403)
    return (
      <section className="pb-state" role="alert">
        <h1>Bạn không có quyền xem chứng nhận này</h1>
        <Link className="mg-link" to="/events">
          Về trang sự kiện
        </Link>
      </section>
    );
  return <RouteError error={error} notFoundTitle="Không tìm thấy chứng nhận" />;
}

export default function Certificate({ loaderData }: Route.ComponentProps) {
  return <CertificateMain key={loaderData.certificate.id} {...loaderData} />;
}
