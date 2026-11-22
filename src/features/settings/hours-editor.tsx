"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import type { Hours } from "@/types/settings";
import { DEFAULT_PERIOD, EXTRA_PERIOD, MAX_PERIODS, WEEKDAYS } from "./hours";

type Props = {
  value: Hours;
  onChange: (hours: Hours) => void;
  errors: Record<string, string>;
};

export function HoursEditor({ value, onChange, errors }: Props) {
  const set = (key: string, periods: Hours[string]) =>
    onChange({ ...value, [key]: periods });

  function copyMondayToAll() {
    const monday = value.mon ?? [];

    onChange(
      Object.fromEntries(
        WEEKDAYS.map((d) => [
          d.key,
          monday.map((p) => ({ ...p })),
        ]),
      ),
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex justify-end">
        <Button type="button" variant="ghost" size="sm" onClick={copyMondayToAll}>
          Copy Monday to all days
        </Button>
      </div>

      <div className="divide-y rounded-md border">
        {WEEKDAYS.map(({ key, label }) => {
          const periods = value[key] ?? [];
          const open = periods.length > 0;

          return (
            <div key={key} className="space-y-2 p-3">
              <div className="flex items-center justify-between">
                <span className="font-medium">{label}</span>

                <div className="flex items-center gap-2">
                  <Switch
                    checked={open}
                    onCheckedChange={(on) =>
                      set(key, on ? [{ ...DEFAULT_PERIOD }] : [])
                    }
                    aria-label={`${label} open`}
                  />
                  <span className="w-12 text-sm text-muted-foreground">
                    {open ? "Open" : "Closed"}
                  </span>
                </div>
              </div>

              {periods.map((p, i) => (
                <div key={i} className="flex flex-wrap items-center gap-2">
                  <Input
                    type="time"
                    className="w-32"
                    aria-label={`${label} opens ${i + 1}`}
                    value={p.open}
                    onChange={(e) =>
                      set(
                        key,
                        periods.map((x, j) =>
                          j === i ? { ...x, open: e.target.value } : x,
                        ),
                      )
                    }
                  />

                  <span className="text-sm text-muted-foreground">to</span>

                  <Input
                    type="time"
                    className="w-32"
                    aria-label={`${label} closes ${i + 1}`}
                    value={p.close}
                    onChange={(e) =>
                      set(
                        key,
                        periods.map((x, j) =>
                          j === i ? { ...x, close: e.target.value } : x,
                        ),
                      )
                    }
                  />

                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    aria-label={`Remove ${label} period ${i + 1}`}
                    onClick={() =>
                      set(
                        key,
                        periods.filter((_, j) => j !== i),
                      )
                    }
                  >
                    Remove
                  </Button>
                </div>
              ))}

              {open && periods.length < MAX_PERIODS && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => set(key, [...periods, { ...EXTRA_PERIOD }])}
                >
                  Add period
                </Button>
              )}

              {errors[key] && (
                <p className="text-sm text-destructive">{errors[key]}</p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
