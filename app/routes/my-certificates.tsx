import { requireRole } from "../auth/mock-auth.server";
import MyCertificatesMain from "../components/outcomes/MyCertificatesMain";
import RouteError from "../components/sharedcomponents/RouteError";
import { loadManagement, noStore } from "../management/route.server";
import { outcomesGateway } from "../outcomes/gateway.server";
import type { Route } from "./+types/my-certificates";

export const headers = noStore;
export const meta = () => [{ title: "Chứng nhận của tôi | SEvent" }];
export async function loader({ request, url }: Route.LoaderArgs) {
  const user = await requireRole(request, url, "Participant");
  return loadManagement(() => outcomesGateway(user, request).myCertificates());
}
export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  return <RouteError error={error} />;
}
export default function MyCertificates({ loaderData }: Route.ComponentProps) {
  return <MyCertificatesMain certificates={loaderData} />;
}
