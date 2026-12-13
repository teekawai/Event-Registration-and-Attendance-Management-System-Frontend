import { redirect } from "react-router";
import { homeFor } from "../auth/auth";
import { currentSession, rolesOf } from "../auth/session.server";
import type { Route } from "./+types/home";

export async function loader({ request }: Route.LoaderArgs) {
  const { user } = await currentSession(request);
  return redirect(user ? homeFor(rolesOf(user)) : "/login", {
    headers: { "Cache-Control": "no-store" },
  });
}

export default function Home() {
  return null;
}
