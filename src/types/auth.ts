export type SessionUser = {
  user_id: string;
  tenant_id: string;
  email: string;
  full_name: string;
  roles: string[];
  permissions: string[];
  branch_ids: string[];
};

export type RegisterInput = {
  restaurant_name: string;
  slug: string;
  currency: string;
  owner_name: string;
  email: string;
  password: string;
};

export type RegisterResult = { tenant_id: string; slug: string; status: "active" | "pending" };
