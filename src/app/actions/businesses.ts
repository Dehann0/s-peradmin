"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/server";
import type {
  Business,
  BusinessFormValues,
  BusinessUpdate,
} from "@/types/business";

export type ActionResult<T = void> =
  | { success: true; data: T }
  | { success: false; error: string };

function validateBusinessInput(input: BusinessFormValues): string | null {
  if (!input.restaurant_name?.trim()) return "Restaurant name is required.";
  if (!input.slug?.trim()) return "Slug is required.";
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(input.slug.trim())) {
    return "Slug must be lowercase letters, numbers, and hyphens only.";
  }
  if (!input.client_supabase_url?.trim()) {
    return "Client Supabase URL is required.";
  }
  try {
    new URL(input.client_supabase_url.trim());
  } catch {
    return "Client Supabase URL is invalid.";
  }
  if (!input.client_supabase_anon_key?.trim()) {
    return "Client Supabase Anon Key is required.";
  }
  if (!input.license_end_date) return "License end date is required.";
  return null;
}

export async function getBusinesses(): Promise<ActionResult<Business[]>> {
  try {
    const supabase = createAdminClient();
    const { data, error } = await supabase
      .from("businesses")
      .select("*")
      .order("restaurant_name", { ascending: true });

    if (error) return { success: false, error: error.message };
    return { success: true, data: (data ?? []) as Business[] };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to load businesses.",
    };
  }
}

export async function createBusiness(
  input: BusinessFormValues
): Promise<ActionResult<Business>> {
  const validationError = validateBusinessInput(input);
  if (validationError) return { success: false, error: validationError };

  try {
    const supabase = createAdminClient();
    const payload = {
      restaurant_name: input.restaurant_name.trim(),
      slug: input.slug.trim().toLowerCase(),
      client_supabase_url: input.client_supabase_url.trim(),
      client_supabase_anon_key: input.client_supabase_anon_key.trim(),
      license_end_date: new Date(input.license_end_date).toISOString(),
      is_active: true,
    };

    const { data, error } = await supabase
      .from("businesses")
      .insert(payload)
      .select()
      .single();

    if (error) return { success: false, error: error.message };

    revalidatePath("/");
    return { success: true, data: data as Business };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to create business.",
    };
  }
}

export async function updateBusiness(
  id: number,
  input: BusinessFormValues
): Promise<ActionResult<Business>> {
  const validationError = validateBusinessInput(input);
  if (validationError) return { success: false, error: validationError };

  try {
    const supabase = createAdminClient();
    const payload: BusinessUpdate = {
      restaurant_name: input.restaurant_name.trim(),
      slug: input.slug.trim().toLowerCase(),
      client_supabase_url: input.client_supabase_url.trim(),
      client_supabase_anon_key: input.client_supabase_anon_key.trim(),
      license_end_date: new Date(input.license_end_date).toISOString(),
    };

    const { data, error } = await supabase
      .from("businesses")
      .update(payload)
      .eq("id", id)
      .select()
      .single();

    if (error) return { success: false, error: error.message };

    revalidatePath("/");
    return { success: true, data: data as Business };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to update business.",
    };
  }
}

export async function toggleBusinessActive(
  id: number,
  isActive: boolean
): Promise<ActionResult<Business>> {
  try {
    const supabase = createAdminClient();
    const { data, error } = await supabase
      .from("businesses")
      .update({ is_active: isActive })
      .eq("id", id)
      .select()
      .single();

    if (error) return { success: false, error: error.message };

    revalidatePath("/");
    return { success: true, data: data as Business };
  } catch (err) {
    return {
      success: false,
      error:
        err instanceof Error ? err.message : "Failed to toggle kill-switch.",
    };
  }
}

export async function deleteBusiness(id: number): Promise<ActionResult> {
  try {
    const supabase = createAdminClient();
    const { error } = await supabase.from("businesses").delete().eq("id", id);

    if (error) return { success: false, error: error.message };

    revalidatePath("/");
    return { success: true, data: undefined };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to delete business.",
    };
  }
}
