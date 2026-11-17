export type Category = {
  id: string;
  name: string;
  description: string | null;
  sort_order: number;
  is_active: boolean;
};

export type MenuItem = {
  id: string;
  category_id: string;
  name: string;
  description: string | null;
  base_price: string; // "950.00"
  prep_time_minutes: number;
  sort_order: number;
  is_active: boolean;
  image_url: string | null;
};