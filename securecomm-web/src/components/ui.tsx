import Link from "next/link";
import { ButtonHTMLAttributes, ReactNode } from "react";

type ButtonProps = {
  href?: string;
  children: ReactNode;
  variant?: "solid" | "outline" | "danger";
  className?: string;
} & ButtonHTMLAttributes<HTMLButtonElement>;

const variantClasses: Record<NonNullable<ButtonProps["variant"]>, string> = {
  solid: "bg-black text-white border-black",
  outline: "bg-white text-black border-black",
  danger: "bg-white text-red-700 border-red-700",
};

export function Button({
  href,
  children,
  variant = "outline",
  className = "",
  ...buttonProps
}: ButtonProps) {
  const classes = `inline-flex items-center justify-center border px-4 py-2 text-sm font-semibold uppercase tracking-[0.12em] ${variantClasses[variant]} ${className}`;
  if (href) {
    return (
      <Link className={classes} href={href}>
        {children}
      </Link>
    );
  }

  return (
    <button className={classes} {...buttonProps}>
      {children}
    </button>
  );
}

export function InputField({
  label,
  placeholder,
  type = "text",
  helper,
}: {
  label: string;
  placeholder: string;
  type?: string;
  helper?: string;
}) {
  return (
    <label className="flex flex-col gap-2">
      <span className="section-title">{label}</span>
      <input
        className="border border-black px-3 py-3 text-sm outline-none"
        placeholder={placeholder}
        type={type}
      />
      {helper ? <span className="helper-text">{helper}</span> : null}
    </label>
  );
}

export function SectionCard({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="panel p-5">
      <div className="mb-4 flex flex-col gap-1">
        <h2 className="text-lg font-bold uppercase tracking-tight">{title}</h2>
        {description ? <p className="helper-text">{description}</p> : null}
      </div>
      {children}
    </section>
  );
}

export function EmptyState({
  title,
  body,
}: {
  title: string;
  body: string;
}) {
  return (
    <div className="panel-muted p-6 text-sm">
      <p className="mb-2 font-semibold uppercase tracking-[0.08em]">{title}</p>
      <p className="helper-text">{body}</p>
    </div>
  );
}

export function StatusPill({ text }: { text: string }) {
  return <span className="status-pill">{text}</span>;
}
