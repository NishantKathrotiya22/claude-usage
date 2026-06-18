import * as React from "react";

export function cn(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(" ");
}

export function Card({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "rounded-xl border border-border bg-card p-5 shadow-sm",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function StatCard({
  label,
  value,
  sub,
  accent,
}: {
  label: string;
  value: string | number;
  sub?: string;
  accent?: "opus" | "sonnet" | "default";
}) {
  const color =
    accent === "opus"
      ? "text-opus"
      : accent === "sonnet"
        ? "text-sonnet"
        : "text-foreground";
  return (
    <Card>
      <div className="text-xs uppercase tracking-wide text-muted-foreground">
        {label}
      </div>
      <div className={cn("mt-2 text-3xl font-semibold tabular-nums", color)}>
        {value}
      </div>
      {sub ? (
        <div className="mt-1 text-xs text-muted-foreground">{sub}</div>
      ) : null}
    </Card>
  );
}

export function FamilyBadge({ family }: { family: string }) {
  const map: Record<string, string> = {
    opus: "bg-opus/15 text-opus border-opus/30",
    sonnet: "bg-sonnet/15 text-sonnet border-sonnet/30",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium capitalize",
        map[family] ?? "bg-muted text-muted-foreground border-border",
      )}
    >
      {family}
    </span>
  );
}

export function Dot({ active }: { active: boolean }) {
  return (
    <span
      title={active ? "active (last 15m)" : "idle"}
      className={cn(
        "inline-block h-2 w-2 rounded-full",
        active ? "bg-emerald-400 shadow-[0_0_8px] shadow-emerald-400/60" : "bg-zinc-600",
      )}
    />
  );
}

export function Table({ children }: { children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-border">
      <table className="w-full text-sm">{children}</table>
    </div>
  );
}

export function Th({
  children,
  className,
}: {
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <th
      className={cn(
        "border-b border-border bg-muted/40 px-4 py-2.5 text-left font-medium text-muted-foreground",
        className,
      )}
    >
      {children}
    </th>
  );
}

export function Td({
  children,
  className,
}: {
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <td className={cn("border-b border-border/60 px-4 py-2.5", className)}>
      {children}
    </td>
  );
}

export function PageHeader({
  title,
  description,
}: {
  title: string;
  description?: string;
}) {
  return (
    <div className="mb-6">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      {description ? (
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      ) : null}
    </div>
  );
}
