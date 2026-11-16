import type { TableStatus } from "@/types/table";

export const STATUSES: TableStatus[] = ["available", "occupied", "reserved", "cleaning"];

export const STATUS_LABEL: Record<TableStatus, string> = {
  available: "Available",
  occupied: "Occupied",
  reserved: "Reserved",
  cleaning: "Cleaning",
};

// Mirrors the backend rules (the server is the source of truth and rejects anything else).
export const NEXT_STATUSES: Record<TableStatus, TableStatus[]> = {
  available: ["reserved", "occupied"],
  reserved: ["available", "occupied"],
  occupied: ["cleaning"],
  cleaning: ["available"],
};

export const ACTION_LABEL: Record<TableStatus, string> = {
  available: "Mark available",
  occupied: "Seat guests",
  reserved: "Reserve",
  cleaning: "Start cleaning",
};

export const STATUS_STYLE: Record<TableStatus, string> = {
  available: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
  occupied: "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300",
  reserved: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  cleaning: "bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300",
};