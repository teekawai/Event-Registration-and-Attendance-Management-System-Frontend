import { data, isRouteErrorResponse, Link } from "react-router";
import { currentSession, requireRole, rolesOf } from "../auth/session.server";
import CertificateMain from "../components/outcomes/CertificateMain";
import RouteError from "../components/sharedcomponents/RouteError";
import outcomes from "../i18n/messages/outcomes";
import { metaT } from "../i18n/meta";
import { useT } from "../i18n/useT";
import { ManagementError } from "../management/contracts";
import { noStore } from "../management/route.server";
import { outcomesGateway } from "../outcomes/gateway.server";
import type { Route } from "./+types/certificate";

export const headers = noStore;
export const meta = ({ loaderData, matches }: Route.MetaArgs) => [
  {
    title: loaderData
      ? loaderData.certificate.number + " | SEvent"
      : metaT(matches, outcomes).certificateTitle,
  },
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
  const t = useT(outcomes);
  if (isRouteErrorResponse(error) && error.status === 403)
    return (
      <section className="pb-state" role="alert">
        <h1>{t.forbiddenTitle}</h1>
        <Link className="mg-link" to="/events">
          {t.toEvents}
        </Link>
      </section>
    );
  return <RouteError error={error} notFoundTitle={t.certificateNotFound} />;
}

export default function Certificate({ loaderData }: Route.ComponentProps) {
  return <CertificateMain key={loaderData.certificate.id} {...loaderData} />;
}
