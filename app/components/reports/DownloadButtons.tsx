import { useRef, useState } from "react";
import reports from "../../i18n/messages/reports";
import { useT } from "../../i18n/useT";

export default function DownloadButtons({
  links,
  disabled,
  errorText,
}: {
  links: { label: string; href: string }[];
  disabled?: boolean;
  errorText: string;
}) {
  const t = useT(reports);
  const inflight = useRef(false);
  const [pending, setPending] = useState("");
  const [error, setError] = useState(false);
  async function download(href: string) {
    if (inflight.current) return;
    inflight.current = true;
    setPending(href);
    setError(false);
    try {
      const response = await fetch(href, { redirect: "error" });
      const name = response.headers
        .get("Content-Disposition")
        ?.match(/^attachment; filename="([^"]+)"$/i)?.[1];
      if (!response.ok || !name) throw new Error("Download failed");
      const url = URL.createObjectURL(await response.blob());
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = name;
      document.body.append(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setError(true);
    } finally {
      inflight.current = false;
      setPending("");
    }
  }
  return (
    <div>
      <div className="mg-row-actions">
        {links.map((link) => (
          <button
            type="button"
            className="mg-btn"
            key={link.href}
            disabled={disabled || !!pending}
            onClick={() => void download(link.href)}
          >
            {pending === link.href ? t.exporting : link.label}
          </button>
        ))}
      </div>
      {error && (
        <p className="mg-error" role="alert">
          {errorText} {t.downloadRetryHint}
        </p>
      )}
    </div>
  );
}
