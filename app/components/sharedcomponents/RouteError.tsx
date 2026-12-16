import { isRouteErrorResponse, Link, useLocation } from "react-router";
import common from "../../i18n/messages/common";
import { useT } from "../../i18n/useT";

// Error state rendered inside the page layout, so the header and menu stay usable.
export default function RouteError({
  error,
  notFoundTitle,
  back,
}: {
  error: unknown;
  notFoundTitle?: string;
  back?: { to: string; label: string };
}) {
  const t = useT(common);
  const location = useLocation();
  const response = isRouteErrorResponse(error) ? error : undefined;
  const data: unknown = response?.data;
  const message =
    typeof data === "object" && data && "message" in data && typeof data.message === "string"
      ? data.message
      : t.tryAgainText;
  const notFound = response?.status === 404;
  return (
    <section className="pb-state" role="alert">
      <h1>{notFound ? (notFoundTitle ?? t.pageNotFound) : t.loadFailed}</h1>
      <p>{notFound ? t.pageNotFoundBody : message}</p>
      <div className="pb-state-actions">
        {back && (
          <Link className="mg-btn mg-primary" to={back.to}>
            {back.label}
          </Link>
        )}
        {!notFound && (
          <Link className="mg-btn" to={location.pathname + location.search} reloadDocument>
            {t.retry}
          </Link>
        )}
      </div>
    </section>
  );
}
