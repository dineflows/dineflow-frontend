import { apiFetch } from "@/lib/api-client";
import type { Category, MenuItem } from "@/types/menu";

export const menuKeys = {
  all: ["menu"] as const,
  categories: ["menu", "categories"] as const,
  items: ["menu", "items"] as const,
};

const json = (body: unknown) => JSON.stringify(body);

export const listCategories = () => apiFetch<Category[]>("/categories");
export const createCategory = (input: { name: string; description?: string }) =>
  apiFetch<Category>("/categories", { method: "POST", body: json(input) });
export const updateCategory = (id: string, patch: { name?: string; description?: string; is_active?: boolean }) =>
  apiFetch<Category>(`/categories/${id}`, { method: "PATCH", body: json(patch) });
export const deleteCategory = (id: string) => apiFetch<void>(`/categories/${id}`, { method: "DELETE" });

export type ItemPayload = {
  category_id: string;
  name: string;
  description?: string;
  base_price: string;
  prep_time_minutes: number;
};

export const listItems = () => apiFetch<MenuItem[]>("/menu-items");
export const createItem = (input: ItemPayload) =>
  apiFetch<MenuItem>("/menu-items", { method: "POST", body: json(input) });
export const updateItem = (id: string, patch: Partial<ItemPayload> & { is_active?: boolean }) =>
  apiFetch<MenuItem>(`/menu-items/${id}`, { method: "PATCH", body: json(patch) });
export const deleteItem = (id: string) => apiFetch<void>(`/menu-items/${id}`, { method: "DELETE" });

// Photos are sent as raw bytes. The server checks the real file type, not this header.
export const uploadItemImage = (id: string, file: File) =>
  apiFetch<{ image_url: string }>(`/menu-items/${id}/image`, {
    method: "PUT",
    headers: { "Content-Type": file.type },
    body: file,
  });
export const deleteItemImage = (id: string) => apiFetch<void>(`/menu-items/${id}/image`, { method: "DELETE" });