import { data, Link } from "react-router";
import { homeFor } from "../auth/auth";
import { currentSession, rolesOf } from "../auth/session.server";
import type { Route } from "./+types/forbidden";

export async function loader({ request }: Route.LoaderArgs) {
  const { user } = await currentSession(request);
  return data({ home: user ? homeFor(rolesOf(user)) : "/login" }, { status: 403 });
}

export function meta() {
  return [{ title: "Không có quyền truy cập | SEvent" }];
}

export default function Forbidden({ loaderData }: Route.ComponentProps) {
  return (
    <main className="mx-auto max-w-3xl p-6">
      <h1 className="text-2xl font-bold">Bạn không có quyền truy cập trang này</h1>
      <Link className="mt-4 inline-block underline" to={loaderData.home}>Quay về trang chính</Link>
    </main>
  );
}
