import { isRouteErrorResponse, Link, useLocation } from "react-router";

// Error state rendered inside the page layout, so the header and menu stay usable.
export default function RouteError({
  error,
  notFoundTitle = "Không tìm thấy trang",
  back,
}: {
  error: unknown;
  notFoundTitle?: string;
  back?: { to: string; label: string };
}) {
  const location = useLocation();
  const response = isRouteErrorResponse(error) ? error : undefined;
  const data: unknown = response?.data;
  const message =
    typeof data === "object" && data && "message" in data && typeof data.message === "string"
      ? data.message
      : "Vui lòng thử lại.";
  const notFound = response?.status === 404;
  return (
    <section className="pb-state" role="alert">
      <h1>{notFound ? notFoundTitle : "Không thể tải dữ liệu"}</h1>
      <p>{notFound ? "Nội dung không tồn tại hoặc không còn được công khai." : message}</p>
      <div className="pb-state-actions">
        {back && (
          <Link className="mg-btn mg-primary" to={back.to}>
            {back.label}
          </Link>
        )}
        {!notFound && (
          <Link className="mg-btn" to={location.pathname + location.search} reloadDocument>
            Thử lại
          </Link>
        )}
      </div>
    </section>
  );
}
