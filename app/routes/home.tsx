import { redirect } from "react-router";
import { homeFor } from "../auth/auth";
import { currentSession, rolesOf } from "../auth/session.server";
import type { Route } from "./+types/home";

// FR-PA-02: /events is the public home page, so guests land there instead of /login.
// An unverified session (API unreachable) is treated as a guest; the cookie is kept.
export async function loader({ request }: Route.LoaderArgs) {
  const { user } = await currentSession(request);
  return redirect(user ? homeFor(rolesOf(user)) : "/events", {
    headers: { "Cache-Control": "no-store" },
  });
}

export default function Home() {
  return null;
}
