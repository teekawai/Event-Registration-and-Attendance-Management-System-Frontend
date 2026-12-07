import { getManagement, isAdminArea, loadManagement, noStore } from "../management/route.server";
import EventsMain from "../components/events/EventsMain";
import type { Route } from "./+types/management-events";

export const headers = noStore;
export const meta = () => [{ title: "Sự kiện | SEvent" }];
export function loader({ request, url }: Route.LoaderArgs) {
  return loadManagement(async () => {
    const gateway = await getManagement(request, url);
    const [page, categories, organisers] = await Promise.all([
      gateway.listEvents(url.searchParams), gateway.listCategories(), gateway.organiserOptions(),
    ]);
    return { page, categories, organisers, admin: isAdminArea(url) };
  });
}

export default function ManagementEvents({ loaderData }: Route.ComponentProps) {
  return <EventsMain loaderData={loaderData} />;
}
