import {
  expect,
  type APIRequestContext,
  type BrowserContext,
} from "@playwright/test";

export const API = process.env.E2E_API_URL ?? "http://localhost:8080";
export const WEB = process.env.E2E_BASE_URL ?? "http://localhost:3000";
export const PASSWORD = "Passw0rd!123";

export type Restaurant = {
  email: string;
  slug: string;
  token: string;
  branchId: string;
};

async function call<T = unknown>(
  request: APIRequestContext,
  method: "GET" | "POST",
  path: string,
  token: string | null,
  data?: unknown,
): Promise<{ status: number; body: T }> {
  const response = await request.fetch(`${API}/api/v1${path}`, {
    method,
    data,
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  return {
    status: response.status(),
    body: (await response.json().catch(() => ({}))) as T,
  };
}

/** Registers a fresh restaurant and fills it with a menu item and tables, straight through the API. */
export async function seedRestaurant(
  request: APIRequestContext,
  tables = ["T1", "T2"],
): Promise<Restaurant> {
  const slug = `e2e-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const email = `${slug}@e2e.test`;

  const registered = await call(request, "POST", "/auth/register", null, {
    restaurant_name: `E2E ${slug}`,
    slug,
    currency: "LKR",
    owner_name: "E2E Owner",
    email,
    password: PASSWORD,
  });
  expect(registered.status, JSON.stringify(registered.body)).toBeLessThan(300);

  const login = await call<{ data: { access_token: string } }>(
    request,
    "POST",
    "/auth/login",
    null,
    {
      email,
      password: PASSWORD,
    },
  );
  expect(login.status, "login (is TENANT_AUTO_APPROVE=true?)").toBe(200);
  const token: string = login.body.data.access_token;

  const branches = await call<{ data: { id: string }[] }>(
    request,
    "GET",
    "/branches",
    token,
  );
  const branchId: string = branches.body.data[0].id;

  const category = await call<{ data: { id: string } }>(
    request,
    "POST",
    "/categories",
    token,
    {
      name: "Mains",
    },
  );
  expect(category.status, JSON.stringify(category.body)).toBeLessThan(300);
  const item = await call(request, "POST", "/menu-items", token, {
    category_id: category.body.data.id,
    name: "Chicken Rice",
    base_price: "950",
  });
  expect(item.status, JSON.stringify(item.body)).toBeLessThan(300);

  for (const number of tables) {
    const table = await call(request, "POST", "/tables", token, {
      branch_id: branchId,
      table_number: number,
      capacity: 4,
    });
    expect(table.status, JSON.stringify(table.body)).toBeLessThan(300);
  }
  return { email, slug, token, branchId };
}

/** Signs the browser in through the app's own login endpoint, so the httpOnly cookies are real. */
export async function signIn(context: BrowserContext, restaurant: Restaurant) {
  const response = await context.request.post(`${WEB}/api/auth/login`, {
    data: { email: restaurant.email, password: PASSWORD },
    headers: { Origin: WEB },
  });
  expect(response.ok(), "sign in through the BFF").toBeTruthy();
}
