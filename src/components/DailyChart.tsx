import type { DailyPoint } from "@/lib/queries";
import { Card } from "./ui";

/** Lightweight stacked bar chart (no chart lib) of daily Opus/Sonnet messages. */
export function DailyChart({ data }: { data: DailyPoint[] }) {
  const max = Math.max(1, ...data.map((d) => d.opus + d.sonnet + d.other));
  return (
    <Card>
      <div className="mb-4 flex items-center justify-between">
        <div className="text-sm font-medium">Daily messages by model</div>
        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-sm bg-opus" /> Opus
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-sm bg-sonnet" /> Sonnet
          </span>
        </div>
      </div>
      <div className="flex h-44 items-end gap-1.5">
        {data.length === 0 && (
          <div className="flex h-full w-full items-center justify-center text-sm text-muted-foreground">
            No usage recorded yet.
          </div>
        )}
        {data.map((d) => {
          const total = d.opus + d.sonnet + d.other;
          return (
            <div
              key={d.date}
              className="group flex flex-1 flex-col items-center justify-end gap-1"
              title={`${d.date} · opus ${d.opus} · sonnet ${d.sonnet}`}
            >
              <div className="flex w-full flex-col-reverse overflow-hidden rounded-t-sm">
                <div
                  className="w-full bg-opus"
                  style={{ height: `${(d.opus / max) * 150}px` }}
                />
                <div
                  className="w-full bg-sonnet"
                  style={{ height: `${(d.sonnet / max) * 150}px` }}
                />
                <div
                  className="w-full bg-muted-foreground/40"
                  style={{ height: `${(d.other / max) * 150}px` }}
                />
              </div>
              <div className="text-[9px] text-muted-foreground">
                {total > 0 ? d.date.slice(5) : ""}
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
