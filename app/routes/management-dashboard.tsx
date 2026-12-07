import { PageHeading } from "../components/sharedcomponents/ManagementUI";
import { getManagement, noStore } from "../management/route.server";
import type { Route } from "./+types/management-dashboard";

export const headers = noStore;
export const meta = () => [{ title: "Thống kê | SEvent" }];

export async function loader({ request, url }: Route.LoaderArgs) {
  await getManagement(request, url);
  return null;
}

export default function ManagementDashboard() {
  return <><PageHeading title="Thống kê" /><section className="mg-card">Thống kê và xuất báo cáo sẽ có ở giai đoạn 6.</section></>;
}
