export type Interval = { open: string; close: string };
export type Hours = Record<string, Interval[]>;

export type BranchSettings = {
  branch_id: string;
  phone: string | null;
  business_hours: Hours;
  receipt_header: string | null;
  receipt_footer: string | null;
  receipt_paper_width: 58 | 80;
  receipt_show_tax_breakdown: boolean;
};

export type TaxRate = {
  id: string;
  name: string;
  rate_percent: string;
  is_inclusive: boolean;
  is_default: boolean;
  is_active: boolean;
};
