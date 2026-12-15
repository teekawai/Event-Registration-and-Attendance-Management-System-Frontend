import { useEffect, useRef } from "react";
import { useRevalidator } from "react-router";
import common from "../../i18n/messages/common";
import { useT } from "../../i18n/useT";

const minimumGap = 5_000;

// Re-reads loader data when the tab becomes visible again, so changes made from another
// account show up (Phase 3 spec). Calls are skipped while one is running or too close together.
export function useRefreshOnReturn() {
  const revalidator = useRevalidator();
  const latest = useRef(revalidator);
  const lastRun = useRef(0);
  useEffect(() => {
    latest.current = revalidator;
  });
  useEffect(() => {
    const onVisibility = () => {
      const { state, revalidate } = latest.current;
      if (document.visibilityState !== "visible" || state !== "idle") return;
      if (Date.now() - lastRun.current < minimumGap) return;
      lastRun.current = Date.now();
      void revalidate();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);
  return revalidator;
}

// "Làm mới" button; also wires the refresh-on-return behaviour for the page that shows it.
export default function RefreshButton() {
  const { state, revalidate } = useRefreshOnReturn();
  const t = useT(common);
  const busy = state === "loading";
  return (
    <div className="mg-refresh">
      <button type="button" className="mg-btn" onClick={() => void revalidate()} disabled={busy}>
        {busy ? t.refreshing : t.refresh}
      </button>
      <span className="mg-hint" aria-live="polite">
        {busy ? t.reloadingData : ""}
      </span>
    </div>
  );
}
