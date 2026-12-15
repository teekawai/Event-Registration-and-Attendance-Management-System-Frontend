import { data, Link } from "react-router";
import { homeFor } from "../auth/auth";
import { currentSession, rolesOf } from "../auth/session.server";
import { tFor } from "../i18n/lang.server";
import auth from "../i18n/messages/auth";
import common from "../i18n/messages/common";
import { metaT } from "../i18n/meta";
import { useT } from "../i18n/useT";
import type { Route } from "./+types/forbidden";

export async function loader({ request }: Route.LoaderArgs) {
  const { user, unverified } = await currentSession(request);
  return data(
    {
      home: user ? homeFor(rolesOf(user)) : "/login",
      notice: unverified ? tFor(request, common).sessionUnverified : null,
    },
    { status: 403 },
  );
}

export function meta({ matches }: Route.MetaArgs) {
  return [{ title: metaT(matches, auth).forbiddenTitle }];
}

export default function Forbidden({ loaderData }: Route.ComponentProps) {
  const t = useT(auth);
  return (
    <main className="mx-auto max-w-3xl p-6">
      <h1 className="text-2xl font-bold">{t.forbiddenHeading}</h1>
      {loaderData.notice && (
        <p className="mt-2" role="status">
          {loaderData.notice}
        </p>
      )}
      <Link className="mt-4 inline-block underline" to={loaderData.home}>
        {t.backToMain}
      </Link>
    </main>
  );
}
