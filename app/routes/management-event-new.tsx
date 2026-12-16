import { redirect, type ShouldRevalidateFunctionArgs } from "react-router";
import management from "../i18n/messages/management";
import { metaT } from "../i18n/meta";
import { formValues, getManagement, loadManagement, mutate, noStore } from "../management/route.server";
import EventNewMain from "../components/events/EventNewMain";
import type { Route } from "./+types/management-event-new";

export const headers = noStore;
export const meta = ({ matches }: Route.MetaArgs) => [{ title: metaT(matches, management).newEventTitle }];

export function shouldRevalidate({ actionStatus, defaultShouldRevalidate }: ShouldRevalidateFunctionArgs) {
  return actionStatus === 404 || defaultShouldRevalidate;
}

export function loader({ request, url }: Route.LoaderArgs) {
  return loadManagement(async () => {
    const gateway = await getManagement(request, url);
    const [categories, organisers] = await Promise.all([gateway.listCategories(), gateway.organiserOptions()]);
    return { categories, organisers };
  });
}

export function action({ request, url }: Route.ActionArgs) {
  return mutate(async () => {
    const gateway = await getManagement(request, url);
    const form = formValues(await request.formData());
    const result = await gateway.execute({ kind: "saveEvent", input: form.event() });
    const list = url.searchParams.get("list");
    return redirect("/admin/events/" + result.id + (list ? "?list=" + encodeURIComponent(list) : ""));
  });
}

export default function ManagementEventNew({ loaderData }: Route.ComponentProps) {
  return <EventNewMain loaderData={loaderData} />;
}
