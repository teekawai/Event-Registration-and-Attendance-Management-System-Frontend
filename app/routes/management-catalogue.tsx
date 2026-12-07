import { formValues, getManagement, loadManagement, mutate, noStore } from "../management/route.server";
import CatalogueMain from "../components/catalogue/CatalogueMain";
import type { Route } from "./+types/management-catalogue";

const categoryPage = (url: URL) => /\/categories\/?$/i.test(url.pathname);
export const headers = noStore;
export function meta({ loaderData }: Route.MetaArgs) {
  return [{ title: (loaderData?.kind === "category" ? "Loại sự kiện" : "Địa điểm") + " | SEvent" }];
}

export function loader({ request, url }: Route.LoaderArgs) {
  return loadManagement(async () => {
    const gateway = await getManagement(request, url);
    return categoryPage(url)
      ? { kind: "category" as const, items: await gateway.listCategories() }
      : { kind: "venue" as const, page: await gateway.listVenues(url.searchParams) };
  });
}

export function action({ request, url }: Route.ActionArgs) {
  return mutate(async () => {
    const gateway = await getManagement(request, url);
    const form = formValues(await request.formData());
    const category = categoryPage(url);
    if (form.intent === "delete") {
      await gateway.execute({ kind: category ? "deleteCategory" : "deleteVenue", id: form.integer("id") });
      return { ok: true, message: "Đã xóa bản ghi." };
    }
    const name = form.value("name");
    if (category) await gateway.execute({ kind: "saveCategory", id: form.id, input: { name, description: form.value("description") } });
    else await gateway.execute({ kind: "saveVenue", id: form.id, input: { name, address: form.value("address"), capacity: form.integer("capacity") } });
    return { ok: true, message: "Đã lưu thay đổi." };
  });
}

export default function ManagementCatalogue({ loaderData }: Route.ComponentProps) {
  return <CatalogueMain loaderData={loaderData} />;
}
