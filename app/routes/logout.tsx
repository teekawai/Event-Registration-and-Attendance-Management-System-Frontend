import { redirect } from "react-router";
import { clearSession } from "../auth/mock-auth.server";
import type { Route } from "./+types/logout";

export async function action({ request }: Route.ActionArgs) {
  return redirect("/login", {
    headers: { "Set-Cookie": await clearSession(request), "Cache-Control": "no-store" },
  });
}
