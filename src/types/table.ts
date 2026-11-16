export type TableStatus = "available" | "occupied" | "reserved" | "cleaning";

export type RestaurantTable = {
  id: string;
  branch_id: string;
  table_number: string;
  capacity: number;
  status: TableStatus;
  is_active: boolean;
  waiters: { id: string; full_name: string }[];
};

export type Occupancy = {
  total: number;
  available: number;
  occupied: number;
  reserved: number;
  cleaning: number;
};