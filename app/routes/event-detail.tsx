import { data, isRouteErrorResponse } from "react-router";
import { currentSession, requireRole } from "../auth/session.server";
import PublicEventMain from "../components/public-event/PublicEventMain";
import RouteError from "../components/sharedcomponents/RouteError";
import { clientLang } from "../i18n/lang";
import { tFor } from "../i18n/lang.server";
import common from "../i18n/messages/common";
import publicText from "../i18n/messages/public";
import { metaT } from "../i18n/meta";
import { useT } from "../i18n/useT";
import { loadManagement, mutate, noStore } from "../management/route.server";
import { registrationGateway } from "../registration/gateway.server";
import type { Route } from "./+types/event-detail";

export const headers = noStore;
export function meta({ loaderData, matches }: Route.MetaArgs) {
  const name = loaderData?.detail.event.name ?? metaT(matches, publicText).eventFallbackTitle;
  return [{ title: name + " | SEvent" }];
}

export function loader({ request, params }: Route.LoaderArgs) {
  return loadManagement(async () => {
    const { user } = await currentSession(request);
    const detail = await registrationGateway(user, request).publicEvent(Number(params.eventId));
    return { detail, role: user?.role ?? null };
  });
}

// FR-PA-04: only Participants register; the gateway applies BR-22 and picks Confirmed/Waitlisted.
export async function action({ request, url }: Route.ActionArgs) {
  const user = await requireRole(request, url, "Participant");
  const form = await request.formData();
  try {
    return await mutate(async () => {
      const sessionId = Number(form.get("sessionId"));
      const result = await registrationGateway(user, request).register(sessionId);
      return { ok: true, result };
    });
  } catch (error) {
    if (error instanceof Response) throw error;
    const message = tFor(request, publicText).registerFailed;
    return data({ message, status: 503 }, { status: 503 });
  }
}

// A failed request (network down, server unreachable) never reaches the server action above.
// Report it at the session card instead of replacing the page with the error boundary.
export async function clientAction({ serverAction }: Route.ClientActionArgs) {
  try {
    return await serverAction();
  } catch (error) {
    if (error instanceof Response || isRouteErrorResponse(error)) throw error;
    return { message: publicText[clientLang()].registerFailed, status: 503 };
  }
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const t = useT(publicText);
  const c = useT(common);
  return (
    <RouteError
      error={error}
      notFoundTitle={t.eventNotFound}
      back={{ to: "/events", label: c.toEventList }}
    />
  );
}

export default function EventDetail({ loaderData }: Route.ComponentProps) {
  return <PublicEventMain loaderData={loaderData} />;
}
