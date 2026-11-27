import { cn } from "@/lib/utils";

export type Bar = { label: string; value: number; tooltip?: string };

/** A small dependency-free bar chart. Long series show only some of the labels. */
export function BarChart({
  data,
  ariaLabel,
  className,
}: {
  data: Bar[];
  ariaLabel: string;
  className?: string;
}) {
  const max = Math.max(0, ...data.map((d) => d.value));
  const every = Math.max(1, Math.ceil(data.length / 12));

  return (
    <div
      role="img"
      aria-label={ariaLabel}
      className={cn("flex h-44 items-end gap-1", className)}
    >
      {data.map((d, i) => {
        const percent = max > 0 ? Math.round((d.value / max) * 100) : 0;
        return (
          <div
            key={`${d.label}-${i}`}
            className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1"
            title={d.tooltip ?? `${d.label}: ${d.value}`}
          >
            <div
              data-testid="bar"
              className="w-full rounded-t bg-primary/80"
              style={{ height: `${percent}%`, minHeight: d.value > 0 ? 2 : 0 }}
            />
            <span className="h-4 truncate text-[10px] text-muted-foreground">
              {i % every === 0 ? d.label : ""}
            </span>
          </div>
        );
      })}
    </div>
  );
}
