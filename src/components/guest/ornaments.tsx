import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export function GoldRule({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center justify-center gap-3 text-gold", className)} aria-hidden="true">
      <span className="h-px w-16 bg-gold/50 sm:w-24" />
      <svg viewBox="0 0 24 24" className="size-3 fill-current">
        <path d="M12 1l2.9 7.6L23 9.3l-6.2 5.2 2 8L12 18.1 5.2 22.5l2-8L1 9.3l8.1-.7z" />
      </svg>
      <span className="h-px w-16 bg-gold/50 sm:w-24" />
    </div>
  );
}

export function Sprig({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 24"
      className={cn("h-5 w-24 text-gold/70", className)}
      fill="none"
      stroke="currentColor"
      strokeWidth="1"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M4 12h112" />
      {[14, 26, 38, 50, 70, 82, 94, 106].map((x) => (
        <g key={x}>
          <path d={`M${x} 12l${x < 60 ? 7 : -7} -7`} />
          <path d={`M${x} 12l${x < 60 ? 7 : -7} 7`} />
        </g>
      ))}
      <circle cx="60" cy="12" r="3" className="fill-burgundy-hover stroke-gold/70" />
    </svg>
  );
}

export function Section({
  id,
  children,
  className,
}: {
  id: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section id={id} className={cn("relative scroll-mt-20 px-5 py-16 sm:py-24", className)}>
      <div className="mx-auto w-full max-w-5xl">{children}</div>
    </section>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  lead,
}: {
  eyebrow: string;
  title: string;
  lead?: string;
}) {
  return (
    <header className="mx-auto mb-10 max-w-2xl text-center">
      <p className="eyebrow text-gold">{eyebrow}</p>
      <h2 className="mt-3 font-display text-4xl font-medium leading-tight text-balance sm:text-5xl">
        {title}
      </h2>
      {lead ? <p className="mt-4 text-base leading-relaxed text-muted-foreground">{lead}</p> : null}
      <GoldRule className="mt-6" />
    </header>
  );
}

export function FieldError({ id, message }: { id: string; message?: string | undefined }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="mt-1.5 text-sm font-medium text-ivory">
      <span aria-hidden="true" className="mr-1 text-gold">
        ●
      </span>
      {message}
    </p>
  );
}
