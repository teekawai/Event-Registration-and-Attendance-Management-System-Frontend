import { currentSession } from "../auth/session.server";
import PublicEventsMain from "../components/public-events/PublicEventsMain";
import RouteError from "../components/sharedcomponents/RouteError";
import publicText from "../i18n/messages/public";
import { metaT } from "../i18n/meta";
import { loadManagement, noStore } from "../management/route.server";
import { registrationGateway } from "../registration/gateway.server";
import type { Route } from "./+types/events";

export const headers = noStore;
export const meta = ({ matches }: Route.MetaArgs) => [
  { title: metaT(matches, publicText).eventsTitle },
];

export function loader({ request, url }: Route.LoaderArgs) {
  return loadManagement(async () => {
    const { user } = await currentSession(request);
    const gateway = registrationGateway(user, request);
    const [page, categories] = await Promise.all([
      gateway.listPublicEvents(url.searchParams),
      gateway.publicCategories(),
    ]);
    return { page, categories };
  });
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  return <RouteError error={error} />;
}

export default function Events({ loaderData }: Route.ComponentProps) {
  return <PublicEventsMain loaderData={loaderData} />;
}
