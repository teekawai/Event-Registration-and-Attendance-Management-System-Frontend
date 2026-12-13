import {
  isRouteErrorResponse,
  Link,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  useLocation,
} from "react-router";

import type { Route } from "./+types/root";
import { sessionMiddleware } from "./auth/session.server";
import "./app.css";

// Shares the API tokens of the request with every loader/action and saves refreshed tokens (BR-03).
export const middleware: Route.MiddlewareFunction[] = [({ request }, next) => sessionMiddleware(request, next)];

export const links: Route.LinksFunction = () => [
  { rel: "preconnect", href: "https://fonts.googleapis.com" },
  {
    rel: "preconnect",
    href: "https://fonts.gstatic.com",
    crossOrigin: "anonymous",
  },
  {
    rel: "stylesheet",
    href: "https://fonts.googleapis.com/css2?family=Inter:ital,opsz,wght@0,14..32,100..900;1,14..32,100..900&display=swap",
  },
];

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration getKey={(location) =>
          /^\/(staff|speaker)\/sessions\/?$/.test(location.pathname) ? location.pathname : location.key
        } />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  return <Outlet />;
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const location = useLocation();
  const area = location.pathname.startsWith("/admin") ? "/admin/events"
    : location.pathname.startsWith("/organiser") ? "/organiser/events" : undefined;
  let message = "Oops!";
  let details = "An unexpected error occurred.";
  let stack: string | undefined;

  if (isRouteErrorResponse(error)) {
    message = error.status === 404 ? "404" : "Error";
    details =
      error.status === 404
        ? "The requested page could not be found."
        : error.statusText || details;
    const data: unknown = error.data;
    const text = typeof data === "object" && data && "message" in data && typeof data.message === "string"
      ? data.message : undefined;
    // Management areas always explain the error; elsewhere a server message (e.g. 503 session not verified) is shown.
    if (area || text) {
      message = error.status === 404 ? "Không tìm thấy dữ liệu" : "Không thể tải dữ liệu";
      details = text ?? "Vui lòng thử lại.";
    }
  } else if (import.meta.env.DEV && error && error instanceof Error) {
    details = error.message;
    stack = error.stack;
  }

  return (
    <main className="pt-16 p-4 container mx-auto">
      <h1>{message}</h1>
      <p>{details}</p>
      {area && <div className="mt-5 flex flex-wrap gap-5">
        <Link className="underline" to={area}>Về danh sách sự kiện</Link>
        <Link className="underline" to={location.pathname + location.search} reloadDocument>Thử lại</Link>
      </div>}
      {stack && (
        <pre className="w-full p-4 overflow-x-auto">
          <code>{stack}</code>
        </pre>
      )}
    </main>
  );
}
