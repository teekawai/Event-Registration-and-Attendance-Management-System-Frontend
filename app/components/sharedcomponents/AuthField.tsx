import type { ComponentProps, ReactNode } from "react";

type Props = ComponentProps<"input"> & { name: string; label: string; error?: string; control?: ReactNode };

export default function AuthField({ name, label, error, control, ...input }: Props) {
  return (
    <div className="auth-field">
      <label htmlFor={name}>{label}</label>
      <div className={control ? "auth-input-control" : undefined}>
        <input
          {...input}
          id={name}
          name={name}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? name + "-error" : undefined}
        />
        {control}
      </div>
      {error && <p className="auth-error" id={name + "-error"}>{error}</p>}
    </div>
  );
}
