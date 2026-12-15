import { redirect } from "react-router";
import { dataMode } from "../api/config.server";
import type { Lang } from "../i18n/lang";
import { langOf, tFor } from "../i18n/lang.server";
import management from "../i18n/messages/management";
import outcomesText from "../i18n/messages/outcomes";
import { metaT } from "../i18n/meta";
import { ManagementError, type Session } from "../management/contracts";
import { managementGateway } from "../management/gateway.server";
import { assignMessage, eventListPath, formValues, getManagement, isAdminArea, loadManagement, loadRegion, managementActor, mutate, noStore } from "../management/route.server";
import type { RegistrationGateway } from "../registration/contracts";
import { registrationGateway } from "../registration/gateway.server";
import { loadRegistrationDrawer } from "../registration/drawer.server";
import EventDetailMain from "../components/events/EventDetailMain";
import { outcomesGateway } from "../outcomes/gateway.server";
import { loadReport } from "../reports/route.server";
import type { Route } from "./+types/management-event-detail";

export const headers = noStore;
export function meta({ loaderData, matches }: Route.MetaArgs) {
  return [{ title: (loaderData?.detail.event.name ?? metaT(matches, management).eventDetailFallback) + " | SEvent" }];
}

export function loader({ request, url, params }: Route.LoaderArgs) {
  return loadManagement(async () => {
    const actor = await managementActor(request, url);
    const gateway = managementGateway(actor, request);
    const id = Number(params.eventId);
    const [detail, categories, organisers, firstVenues] = await Promise.all([
      gateway.eventDetail(id), gateway.listCategories(), gateway.organiserOptions(),
      gateway.listVenues(new URLSearchParams({ pageSize: "100" })),
    ]);
    const venuePages = await Promise.all(Array.from({ length: Math.max(0, Math.ceil(firstVenues.total / firstVenues.pageSize) - 1) }, (_, index) =>
      gateway.listVenues(new URLSearchParams({ page: String(index + 2), pageSize: "100" }))));
    const venues = [firstVenues, ...venuePages].flatMap(page => page.items);
    // Time-dependent rules are evaluated here so rendering stays pure.
    const now = Date.now();
    const canPublish = detail.sessions.length > 0 && Date.parse(detail.event.registrationDeadline) > now;
    const canComplete = Date.parse(detail.event.endAt) <= now;
    const registrations = url.searchParams.get("tab") === "registrations"
      ? await registrationsTab(registrationGateway(actor, request), detail.sessions, url.searchParams, langOf(request))
      : undefined;
    const tab = url.searchParams.get("tab");
    const outcomes = outcomesGateway(actor, request);
    const session = detail.sessions.find(item => item.id === Number(url.searchParams.get("session"))) ?? detail.sessions[0];
    const [feedback, eligibility] = await Promise.all([
      tab === "feedback" && session ? loadRegion(outcomes.feedback(session.id, url.searchParams)) : undefined,
      tab === "certificates" ? loadRegion(outcomes.eligibility(id, url.searchParams)) : undefined,
    ]);
    const reports = tab === "reports" ? await loadReport(request, actor, url.searchParams, id) : undefined;
    // FR-OR-04/05: in API mode the Organiser never sets a password; new accounts get an activation code (BR-07, BR-08).
    const assignPassword = dataMode() !== "api";
    return { detail, categories, organisers, venues, admin: isAdminArea(url), base: eventListPath(url), canPublish, canComplete, registrations,
      feedback, feedbackSessionId: session?.id, eligibility, reports, assignPassword };
  });
}

// FR-OR-06/07/08: registrations of one session, its waitlist, and the drawer opened by `reg`.
async function registrationsTab(gateway: RegistrationGateway, sessions: Session[], query: URLSearchParams, lang: Lang) {
  const session = sessions.find(item => item.id === Number(query.get("session"))) ?? sessions[0];
  if (!session) return null;
  const view = query.get("view") === "waitlist" ? "waitlist" as const : "all" as const;
  // A failing list stays inside the tab (message + retry button) instead of breaking the page.
  const list = async () => {
    try {
      return view === "all"
        ? { page: await gateway.sessionRegistrations(session.id, query) }
        : { waitlist: await gateway.waitlist(session.id) };
    } catch (error) {
      if (error instanceof ManagementError && error.status !== 403) return { error: error.message };
      throw error;
    }
  };
  const [lists, drawer] = await Promise.all([
    list(),
    query.get("reg") ? loadRegistrationDrawer(gateway, Number(query.get("reg")), lang) : undefined,
  ]);
  return { sessionId: session.id, view, page: undefined, waitlist: undefined, error: undefined, ...lists, drawer };
}

export function action({ request, url, params }: Route.ActionArgs) {
  return mutate(async () => {
    const form = formValues(await request.formData());
    const t = tFor(request, management);
    const eventId = Number(params.eventId);
    if (form.intent === "issueCertificates") {
      const actor = await managementActor(request, url);
      const { issued } = await outcomesGateway(actor, request).issue(eventId);
      const o = tFor(request, outcomesText);
      return { ok: true, issued, message: issued ? o.certificatesIssued(issued) : o.noNewCertificates };
    }
    const gateway = await getManagement(request, url);
    switch (form.intent) {
      case "saveEvent":
        await gateway.execute({ kind: "saveEvent", id: eventId, input: form.event() });
        break;
      case "deleteEvent": {
        await gateway.execute({ kind: "deleteEvent", id: eventId });
        const list = url.searchParams.get("list");
        return redirect(eventListPath(url) + (list ? "?" + new URLSearchParams(list) : ""));
      }
      case "transition":
        await gateway.execute({ kind: "transition", id: eventId, ...form.transition() });
        break;
      case "saveSession":
        await gateway.execute({ kind: "saveSession", id: form.id, eventId, input: form.session() });
        break;
      case "deleteSession":
        await gateway.execute({ kind: "deleteSession", id: form.integer("id"), eventId });
        break;
      case "assign": {
        const input = form.account();
        const result = await gateway.execute({ kind: "assign", eventId, sessionId: form.sessionId, input });
        return { ok: true, message: assignMessage(input.email, result, langOf(request)) };
      }
      case "unassign":
        await gateway.execute({ kind: "unassign", eventId, sessionId: form.sessionId, id: form.integer("id") });
        break;
      default:
        throw new Response(t.invalidAction, { status: 400 });
    }
    return { ok: true, message: t.eventUpdated };
  });
}

export default function ManagementEventDetail({ loaderData }: Route.ComponentProps) {
  return <EventDetailMain loaderData={loaderData} />;
}
