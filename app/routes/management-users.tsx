import { tFor } from "../i18n/lang.server";
import management from "../i18n/messages/management";
import { metaT } from "../i18n/meta";
import { formValues, getManagement, loadManagement, mutate, noStore } from "../management/route.server";
import UsersMain from "../components/users/UsersMain";
import type { Route } from "./+types/management-users";

export const headers = noStore;
export const meta = ({ matches }: Route.MetaArgs) => [{ title: metaT(matches, management).usersTitle }];

export function loader({ request, url }: Route.LoaderArgs) {
  return loadManagement(async () => (await getManagement(request, url)).listUsers(url.searchParams));
}

export function action({ request, url }: Route.ActionArgs) {
  return mutate(async () => {
    const gateway = await getManagement(request, url);
    const form = formValues(await request.formData());
    await gateway.execute({ kind: "createOrganiser", input: form.account() });
    return { ok: true, message: tFor(request, management).organiserCreated };
  });
}

export default function ManagementUsers({ loaderData }: Route.ComponentProps) {
  return <UsersMain loaderData={loaderData} />;
}
