import { data, isRouteErrorResponse } from "react-router";
import { requireRole } from "../auth/session.server";
import { outcomesGateway } from "../outcomes/gateway.server";
import MyRegistrationsMain from "../components/my-registrations/MyRegistrationsMain";
import RouteError from "../components/sharedcomponents/RouteError";
import { clientLang } from "../i18n/lang";
import { langOf, tFor } from "../i18n/lang.server";
import publicText from "../i18n/messages/public";
import { metaT } from "../i18n/meta";
import { ManagementError } from "../management/contracts";
import { formValues, loadManagement, mutate, noStore } from "../management/route.server";
import { loadRegistrationDrawer } from "../registration/drawer.server";
import { registrationGateway } from "../registration/gateway.server";
import type { Route } from "./+types/my-registrations";

export const headers = noStore;
export const meta = ({ matches }: Route.MetaArgs) => [
  { title: metaT(matches, publicText).myRegistrationsTitle },
];

export function loader({ request, url }: Route.LoaderArgs) {
  return loadManagement(async () => {
    const user = await requireRole(request, url, "Participant");
    const gateway = registrationGateway(user, request);
    // The unfiltered list feeds the event filter and tells "no registrations" from "no match".
    const reg = Number(url.searchParams.get("reg"));
    const [items, all, drawer] = await Promise.all([
      gateway.myRegistrations(url.searchParams),
      gateway.myRegistrations(new URLSearchParams()),
      // GET /registrations/{id}: the gateway only lets Participants read their own.
      reg ? loadRegistrationDrawer(gateway, reg, langOf(request)) : undefined,
    ]);
    const events = Array.from(
      new Map(all.map((item) => [item.eventId, item.eventName])),
      ([id, name]) => ({
        id,
        name,
      }),
    );
    return { items, events, total: all.length, drawer, verificationFailed: false };
  });
}

export async function clientLoader({ url, serverLoader }: Route.ClientLoaderArgs) {
  try {
    return await serverLoader();
  } catch (error) {
    if (
      !url.searchParams.has("verifyFeedback") ||
      error instanceof Response ||
      isRouteErrorResponse(error)
    )
      throw error;
    return { items: [], events: [], total: 0, drawer: undefined, verificationFailed: true };
  }
}

// FR-PA-05: the gateway checks ownership and state, then promotes the waitlist when needed.
export async function action({ request, url }: Route.ActionArgs) {
  const user = await requireRole(request, url, "Participant");
  const payload = await request.formData();
  const form = formValues(payload);
  const t = tFor(request, publicText);
  return mutate(async () => {
    if (form.intent === "feedback") {
      try {
        await outcomesGateway(user, request).sendFeedback(
          form.integer("id"),
          form.integer("rating"),
          String(payload.get("comment") ?? ""),
        );
      } catch (error) {
        // A timeout or lost connection: the API may have saved it (BR-31 allows one per registration).
        if (error instanceof ManagementError && error.code === "NETWORK_ERROR")
          return data(
            { ok: false, uncertain: true, status: 503, message: t.uncertainFeedback },
            { status: 503 },
          );
        throw error;
      }
      return data({ ok: true, message: t.feedbackSent }, { status: 201 });
    }
    await registrationGateway(user, request).cancel(form.integer("id"));
    return { ok: true, message: t.cancelledNotice };
  });
}

export async function clientAction({ request, serverAction }: Route.ClientActionArgs) {
  const form = await request.clone().formData();
  try {
    return await serverAction();
  } catch (error) {
    if (
      form.get("intent") !== "feedback" ||
      error instanceof Response ||
      isRouteErrorResponse(error)
    )
      throw error;
    return {
      ok: false,
      uncertain: true,
      status: 503,
      message: publicText[clientLang()].uncertainFeedback,
    };
  }
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  return <RouteError error={error} />;
}

export default function MyRegistrations({ loaderData }: Route.ComponentProps) {
  return <MyRegistrationsMain loaderData={loaderData} />;
}
