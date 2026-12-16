import { Form, useLocation } from "react-router";
import { langs, type Lang } from "../../i18n/lang";
import common from "../../i18n/messages/common";
import { useLang, useT } from "../../i18n/useT";
import "../../assets/language.css";

const labels: Record<Lang, { short: string; name: string }> = {
  vi: { short: "VI", name: "Tiếng Việt" },
  en: { short: "EN", name: "English" },
};

// Plain POST to /language, so it also works without JavaScript; the redirect comes back to this page.
export default function LanguageSwitch() {
  const t = useT(common);
  const lang = useLang();
  const location = useLocation();
  return (
    <Form method="post" action="/language" className="lang-switch">
      <input type="hidden" name="returnTo" value={location.pathname + location.search} />
      <div role="group" aria-label={t.language}>
        {langs.map((item) => (
          <button
            key={item}
            type="submit"
            name="lang"
            value={item}
            lang={item}
            title={labels[item].name}
            className="lang-switch-btn"
            aria-pressed={item === lang}
          >
            {labels[item].short}
          </button>
        ))}
      </div>
    </Form>
  );
}
