import ReportDashboard from "../components/reports/ReportDashboard";
import reports from "../i18n/messages/reports";
import { metaT } from "../i18n/meta";
import { managementActor, noStore } from "../management/route.server";
import { managementGateway } from "../management/gateway.server";
import { loadReport } from "../reports/route.server";
import type { Route } from "./+types/management-dashboard";

export const headers = noStore;
export const meta = ({ matches }: Route.MetaArgs) => [{ title: metaT(matches, reports).title }];

export async function loader({ request, url }: Route.LoaderArgs) {
  const actor = await managementActor(request, url);
  const [screen, categories] = await Promise.all([
    loadReport(request, actor, url.searchParams),
    managementGateway(actor, request).listCategories(),
  ]);
  return { screen, options: categories.map((item) => ({ id: item.id, label: item.name })) };
}

export default function ManagementDashboard({ loaderData }: Route.ComponentProps) {
  return <ReportDashboard {...loaderData} />;
}
