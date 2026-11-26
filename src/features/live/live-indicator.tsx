"use client";

import { useSyncExternalStore } from "react";
import { Volume2, VolumeX } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useLiveStatus } from "./live-status";
import {
  playBeep,
  setSoundEnabled,
  soundEnabled,
  subscribeSoundEnabled,
} from "./sound";

const LABEL = {
  connecting: "Connecting",
  live: "Live",
  reconnecting: "Reconnecting",
} as const;
const DOT = {
  connecting: "bg-slate-400",
  live: "bg-emerald-500",
  reconnecting: "bg-amber-500 animate-pulse",
} as const;

/** Shows whether live updates work, plus the sound switch (browsers need a click before they allow sound). */
export function LiveIndicator() {
  const status = useLiveStatus();
  const sound = useSyncExternalStore(
    subscribeSoundEnabled,
    soundEnabled,
    () => false,
  );

  if (status === "off") return null;

  function toggle() {
    const next = !sound;
    setSoundEnabled(next);
    if (next) playBeep("ready", true); // test beep, also unlocks audio
  }

  return (
    <div className="flex items-center gap-1">
      <span
        className="flex items-center gap-1.5 text-xs text-muted-foreground"
        role="status"
        aria-label={`Live updates: ${LABEL[status]}`}
      >
        <span className={cn("size-2 rounded-full", DOT[status])} aria-hidden />
        <span className="hidden sm:inline">{LABEL[status]}</span>
      </span>
      <Button
        variant="ghost"
        size="icon"
        className="size-8"
        onClick={toggle}
        aria-pressed={sound}
        aria-label={sound ? "Turn sound off" : "Turn sound on"}
      >
        {sound ? (
          <Volume2 className="size-4" />
        ) : (
          <VolumeX className="size-4" />
        )}
      </Button>
    </div>
  );
}
