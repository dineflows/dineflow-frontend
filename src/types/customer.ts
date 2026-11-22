export type Customer = {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  notes: string | null;
  is_active: boolean;
  created_at: string;
};

export type Address = {
  id: string;
  label: string;
  line1: string;
  line2: string | null;
  city: string;
  postal_code: string | null;
  instructions: string | null;
  is_default: boolean;
};

export type CustomerDetail = Customer & { addresses: Address[] };
