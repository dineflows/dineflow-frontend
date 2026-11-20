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

export type Variant = {
  id: string;
  name: string;
  price_delta: string;
  is_default: boolean;
  sort_order: number;
  is_active: boolean;
};

export type AddOn = { id: string; name: string; price: string; is_active: boolean };

export type ItemDetail = MenuItem & { variants: Variant[]; add_ons: AddOn[] };

export type BranchSetting = {
  menu_item_id: string;
  branch_id: string;
  is_available: boolean;
  price_override: string | null;
};