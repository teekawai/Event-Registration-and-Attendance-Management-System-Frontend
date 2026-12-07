import { formValues, getManagement, loadManagement, mutate, noStore } from "../management/route.server";
import UsersMain from "../components/users/UsersMain";
import type { Route } from "./+types/management-users";

export const headers = noStore;
export const meta = () => [{ title: "Người dùng | SEvent" }];

export function loader({ request, url }: Route.LoaderArgs) {
  return loadManagement(async () => (await getManagement(request, url)).listUsers(url.searchParams));
}

export function action({ request, url }: Route.ActionArgs) {
  return mutate(async () => {
    const gateway = await getManagement(request, url);
    const form = formValues(await request.formData());
    await gateway.execute({ kind: "createOrganiser", input: form.account() });
    return { ok: true, message: "Đã tạo tài khoản Organiser." };
  });
}

export default function ManagementUsers({ loaderData }: Route.ComponentProps) {
  return <UsersMain loaderData={loaderData} />;
}
