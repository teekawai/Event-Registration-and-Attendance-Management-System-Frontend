import { useEffect, useRef, type KeyboardEvent } from "react";
import { Form } from "react-router";
import common from "../../i18n/messages/common";
import { useT } from "../../i18n/useT";
import LanguageSwitch from "./LanguageSwitch";

// Gear menu of the management shell: the VI/EN switch and Log out (Admin design: account and
// Log out at the foot of the navbar). Built on <details>, so it opens and both forms post
// without JavaScript; with JavaScript, Esc or a click outside closes it and focus returns to the gear.
export default function SettingsMenu({ placement }: { placement: "up" | "down" }) {
  const t = useT(common);
  const menu = useRef<HTMLDetailsElement>(null);
  function close(focusGear: boolean) {
    const details = menu.current;
    if (!details?.open) return;
    details.open = false;
    if (focusGear) details.querySelector("summary")?.focus();
  }
  useEffect(() => {
    function outside(event: PointerEvent) {
      if (menu.current && !menu.current.contains(event.target as Node)) close(false);
    }
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, []);
  function onKeyDown(event: KeyboardEvent<HTMLDetailsElement>) {
    if (event.key !== "Escape" || !menu.current?.open) return;
    event.preventDefault();
    close(true);
  }
  return (
    <details ref={menu} className={"mg-settings mg-settings-" + placement} onKeyDown={onKeyDown}>
      <summary aria-label={t.settings} title={t.settings}>
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
          <path
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M10.3 4.3c.4-1.7 3-1.7 3.4 0a1.7 1.7 0 0 0 2.6 1.1c1.5-.9 3.3.8 2.4 2.4a1.7 1.7 0 0 0 1 2.5c1.8.4 1.8 3 0 3.4a1.7 1.7 0 0 0-1 2.6c.9 1.5-.9 3.3-2.4 2.4a1.7 1.7 0 0 0-2.6 1c-.4 1.8-3 1.8-3.4 0a1.7 1.7 0 0 0-2.5-1c-1.6.9-3.3-.9-2.4-2.4a1.7 1.7 0 0 0-1.1-2.6c-1.7-.4-1.7-3 0-3.4a1.7 1.7 0 0 0 1.1-2.5c-.9-1.6.8-3.3 2.4-2.4a1.7 1.7 0 0 0 2.5-1.1Z"
          />
          <circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" strokeWidth="1.8" />
        </svg>
      </summary>
      <div className="mg-settings-menu">
        <div className="mg-settings-row">
          <span>{t.language}</span>
          <LanguageSwitch />
        </div>
        <Form method="post" action="/logout">
          <button type="submit" className="mg-settings-logout">
            {t.logout}
          </button>
        </Form>
      </div>
    </details>
  );
}
