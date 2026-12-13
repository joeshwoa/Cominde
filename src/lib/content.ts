import { createClient } from "@supabase/supabase-js";
import type { ClientCase, Product } from "./types";

function createPublicClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function getPublishedProducts(): Promise<Product[]> {
  try {
    const supabase = createPublicClient();
    if (!supabase) return [];
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .eq("published", true)
      .order("sort", { ascending: true });

    if (error) {
      console.error("products fetch", error.message);
      return [];
    }
    return (data as Product[]) ?? [];
  } catch (e) {
    console.error("products fetch", e);
    return [];
  }
}

export async function getPublishedClients(): Promise<ClientCase[]> {
  try {
    const supabase = createPublicClient();
    if (!supabase) return [];
    const { data, error } = await supabase
      .from("clients")
      .select("*")
      .eq("published", true)
      .order("sort", { ascending: true });

    if (error) {
      console.error("clients fetch", error.message);
      return [];
    }
    return (data as ClientCase[]) ?? [];
  } catch (e) {
    console.error("clients fetch", e);
    return [];
  }
}
