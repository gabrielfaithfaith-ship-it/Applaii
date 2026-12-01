import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

type ButtonVariant = "primary" | "secondary" | "quiet" | "danger";

const buttonBase =
  "inline-flex items-center justify-center gap-2 rounded-[var(--radius-sm)] px-4 py-2.5 text-sm font-medium transition-colors duration-150 ease-[var(--ease-out)] enabled:active:scale-[0.96] disabled:cursor-not-allowed disabled:opacity-50";

const buttonVariants: Record<ButtonVariant, string> = {
  primary: "bg-primary text-primary-foreground hover:bg-primary-strong",
  secondary: "border border-border bg-background text-foreground hover:bg-surface",
  quiet: "text-foreground hover:bg-surface",
  danger: "border border-error/30 bg-background text-error hover:bg-error/5",
};

export function Button({
  variant = "primary",
  className,
  type = "button",
  ...props
}: ComponentProps<"button"> & { variant?: ButtonVariant }) {
  return (
    <button
      type={type}
      className={cn(buttonBase, buttonVariants[variant], className)}
      {...props}
    />
  );
}

export function ButtonLink({
  variant = "primary",
  className,
  ...props
}: ComponentProps<typeof Link> & { variant?: ButtonVariant }) {
  return (
    <Link
      className={cn(buttonBase, buttonVariants[variant], className)}
      {...props}
    />
  );
}

export function Container({
  className,
  ...props
}: ComponentProps<"div">) {
  return <div className={cn("shell", className)} {...props} />;
}

export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: ReactNode;
  tone?: "neutral" | "accent" | "success" | "warning" | "error";
  className?: string;
}) {
  const tones = {
    neutral: "border-border bg-surface text-muted",
    accent: "border-primary/20 bg-primary-soft text-primary",
    success: "border-success/20 bg-success/5 text-success",
    warning: "border-warning/25 bg-warning/5 text-warning",
    error: "border-error/25 bg-error/5 text-error",
  } as const;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] border px-2 py-1 text-xs font-medium",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function Field({
  label,
  hint,
  error,
  id,
  className,
  ...props
}: ComponentProps<"input"> & {
  label: string;
  hint?: string;
  error?: string[];
}) {
  const describedBy = error?.length ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        className={cn("field", error?.length && "field-error", className)}
        aria-describedby={describedBy}
        aria-invalid={error?.length ? true : undefined}
        {...props}
      />
      {error?.length ? (
        <p id={`${id}-error`} className="text-xs text-error" role="alert">
          {error[0]}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-xs text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function TextArea({
  label,
  hint,
  error,
  id,
  className,
  ...props
}: ComponentProps<"textarea"> & {
  label: string;
  hint?: string;
  error?: string[];
}) {
  const describedBy = error?.length ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <textarea
        id={id}
        className={cn("field min-h-24 resize-y", error?.length && "field-error", className)}
        aria-describedby={describedBy}
        aria-invalid={error?.length ? true : undefined}
        {...props}
      />
      {error?.length ? (
        <p id={`${id}-error`} className="text-xs text-error" role="alert">
          {error[0]}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-xs text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function Select({
  label,
  error,
  id,
  children,
  className,
  ...props
}: ComponentProps<"select"> & {
  label: string;
  error?: string[];
}) {
  const describedBy = error?.length ? `${id}-error` : undefined;
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <select
        id={id}
        className={cn("field", error?.length && "field-error", className)}
        aria-describedby={describedBy}
        aria-invalid={error?.length ? true : undefined}
        {...props}
      >
        {children}
      </select>
      {error?.length ? (
        <p id={`${id}-error`} className="text-xs text-error" role="alert">
          {error[0]}
        </p>
      ) : null}
    </div>
  );
}

export function Alert({
  tone = "info",
  title,
  children,
}: {
  tone?: "info" | "error" | "success";
  title: string;
  children: ReactNode;
}) {
  const tones = {
    info: "border-primary/20 bg-primary-soft text-foreground",
    error: "border-error/25 bg-error/5 text-foreground",
    success: "border-success/25 bg-success/5 text-foreground",
  } as const;
  return (
    <div className={cn("rounded-[var(--radius-md)] border p-4 text-sm", tones[tone])}>
      <p className="font-medium">{title}</p>
      <div className="mt-1 text-muted">{children}</div>
    </div>
  );
}

export function ProgressBar({
  value,
  label,
  tone = "default",
}: {
  value: number;
  label: string;
  tone?: "default" | "inverse";
}) {
  const bounded = Math.max(0, Math.min(100, Math.round(value)));
  const inverse = tone === "inverse";
  return (
    <div className="grid gap-2">
      <div
        className={cn(
          "flex items-center justify-between text-xs",
          inverse ? "text-white/70" : "text-muted",
        )}
      >
        <span>{label}</span>
        <span className="data-num">{bounded}%</span>
      </div>
      <div
        className={cn(
          "h-1.5 w-full overflow-hidden rounded-none",
          inverse ? "bg-white/20" : "bg-border",
        )}
        role="progressbar"
        aria-label={label}
        aria-valuenow={bounded}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className={cn("h-full", inverse ? "bg-primary-light" : "bg-primary")}
          style={{ width: `${bounded}%` }}
        />
      </div>
    </div>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "start",
  tone = "default",
}: {
  eyebrow: string;
  title: string;
  description?: string;
  align?: "start" | "center";
  tone?: "default" | "inverse";
}) {
  const inverse = tone === "inverse";
  return (
    <div
      className={cn(
        "max-w-2xl",
        align === "center" && "mx-auto text-center",
      )}
    >
      <p className={cn("mono", inverse ? "text-primary-light" : "text-primary")}>
        {eyebrow}
      </p>
      <h2 className="mt-3 text-[1.75rem] leading-tight sm:text-[2rem]">{title}</h2>
      {description ? (
        <p
          className={cn(
            "mt-4 text-base leading-relaxed",
            inverse ? "text-white/70" : "text-muted",
          )}
        >
          {description}
        </p>
      ) : null}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="surface grid gap-3 p-8 text-center">
      <p className="font-medium">{title}</p>
      <p className="mx-auto max-w-md text-sm text-muted">{description}</p>
      {action ? <div className="mt-2 flex justify-center">{action}</div> : null}
    </div>
  );
}
