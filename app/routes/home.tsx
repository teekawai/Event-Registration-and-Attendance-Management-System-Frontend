import { redirect } from "react-router";
import { roleHome } from "../auth/auth";
import { currentSession } from "../auth/mock-auth.server";
import type { Route } from "./+types/home";

export async function loader({ request }: Route.LoaderArgs) {
  const { user } = await currentSession(request);
  return redirect(user ? roleHome[user.role] : "/login", {
    headers: { "Cache-Control": "no-store" },
  });
}

export default function Home() {
  return null;
}
