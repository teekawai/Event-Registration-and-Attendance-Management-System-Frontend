import { redirect } from "react-router";
import { signOut } from "../auth/session.server";
import type { Route } from "./+types/logout";

export async function action({ request }: Route.ActionArgs) {
  return redirect("/login", {
    headers: { ...(await signOut(request)), "Cache-Control": "no-store" },
  });
}
