import { redirect } from "react-router";
import { eventListPath, formValues, getManagement, isAdminArea, loadManagement, mutate, noStore } from "../management/route.server";
import EventDetailMain from "../components/events/EventDetailMain";
import type { Route } from "./+types/management-event-detail";

export const headers = noStore;
export function meta({ loaderData }: Route.MetaArgs) {
  return [{ title: (loaderData?.detail.event.name ?? "Chi tiết sự kiện") + " | SEvent" }];
}

export function loader({ request, url, params }: Route.LoaderArgs) {
  return loadManagement(async () => {
    const gateway = await getManagement(request, url);
    const id = Number(params.eventId);
    const [detail, categories, organisers, firstVenues] = await Promise.all([
      gateway.eventDetail(id), gateway.listCategories(), gateway.organiserOptions(),
      gateway.listVenues(new URLSearchParams({ pageSize: "100" })),
    ]);
    const venuePages = await Promise.all(Array.from({ length: Math.max(0, Math.ceil(firstVenues.total / firstVenues.pageSize) - 1) }, (_, index) =>
      gateway.listVenues(new URLSearchParams({ page: String(index + 2), pageSize: "100" }))));
    const venues = [firstVenues, ...venuePages].flatMap(page => page.items);
    return { detail, categories, organisers, venues, admin: isAdminArea(url), base: eventListPath(url) };
  });
}

export function action({ request, url, params }: Route.ActionArgs) {
  return mutate(async () => {
    const gateway = await getManagement(request, url);
    const form = formValues(await request.formData());
    const eventId = Number(params.eventId);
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
      case "assign":
        await gateway.execute({ kind: "assign", eventId, sessionId: form.sessionId, input: form.account() });
        break;
      case "unassign":
        await gateway.execute({ kind: "unassign", eventId, sessionId: form.sessionId, id: form.integer("id") });
        break;
      default:
        throw new Response("Thao tác không hợp lệ.", { status: 400 });
    }
    return { ok: true, message: "Đã cập nhật sự kiện." };
  });
}

export default function ManagementEventDetail({ loaderData }: Route.ComponentProps) {
  return <EventDetailMain loaderData={loaderData} />;
}
