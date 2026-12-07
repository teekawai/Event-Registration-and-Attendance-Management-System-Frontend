import type { ComponentProps } from "react";

export default function Button(props: ComponentProps<"button">) {
  return <button {...props} className={["sevent-button", props.className].filter(Boolean).join(" ")} />;
}
