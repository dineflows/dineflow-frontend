import { apiFetch } from "@/lib/api-client";
import type { AddOn, BranchSetting, Category, ItemDetail, MenuItem, Variant } from "@/types/menu";

export const menuKeys = {
  all: ["menu"] as const,
  categories: ["menu", "categories"] as const,
  items: ["menu", "items"] as const,
  addOns: ["menu", "add-ons"] as const,
  item: (id: string) => ["menu", "item", id] as const,
  branchSettings: (id: string) => ["menu", "branch-settings", id] as const,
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

// ---- item options ----------------------------------------------------------

export const getItemDetail = (id: string) => apiFetch<ItemDetail>(`/menu-items/${id}`);

export type VariantPayload = { name: string; price_delta: string; is_default?: boolean };
export const createVariant = (itemId: string, input: VariantPayload) =>
  apiFetch<Variant>(`/menu-items/${itemId}/variants`, { method: "POST", body: json(input) });
export const updateVariant = (itemId: string, variantId: string, patch: Partial<VariantPayload> & { is_active?: boolean }) =>
  apiFetch<Variant>(`/menu-items/${itemId}/variants/${variantId}`, { method: "PATCH", body: json(patch) });
export const deleteVariant = (itemId: string, variantId: string) =>
  apiFetch<void>(`/menu-items/${itemId}/variants/${variantId}`, { method: "DELETE" });

export const listAddOns = () => apiFetch<AddOn[]>("/add-ons");
export const createAddOn = (input: { name: string; price: string }) =>
  apiFetch<AddOn>("/add-ons", { method: "POST", body: json(input) });
export const updateAddOn = (id: string, patch: { name?: string; price?: string; is_active?: boolean }) =>
  apiFetch<AddOn>(`/add-ons/${id}`, { method: "PATCH", body: json(patch) });
export const deleteAddOn = (id: string) => apiFetch<void>(`/add-ons/${id}`, { method: "DELETE" });
export const setItemAddOns = (itemId: string, addOnIds: string[]) =>
  apiFetch<ItemDetail>(`/menu-items/${itemId}/add-ons`, { method: "PUT", body: json({ add_on_ids: addOnIds }) });

export const listBranchSettings = (itemId: string) =>
  apiFetch<BranchSetting[]>(`/menu-items/${itemId}/branch-settings`);
export const putBranchSetting = (
  itemId: string,
  branchId: string,
  input: { is_available: boolean; price_override: string | null },
) =>
  apiFetch<BranchSetting>(`/menu-items/${itemId}/branch-settings/${branchId}`, { method: "PUT", body: json(input) });
export const deleteBranchSetting = (itemId: string, branchId: string) =>
  apiFetch<void>(`/menu-items/${itemId}/branch-settings/${branchId}`, { method: "DELETE" });