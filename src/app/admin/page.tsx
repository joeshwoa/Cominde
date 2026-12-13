import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export default async function AdminHomePage() {
  const supabase = await createClient();
  const [{ count: products }, { count: clients }, { count: sessions }] =
    await Promise.all([
      supabase.from("products").select("*", { count: "exact", head: true }),
      supabase.from("clients").select("*", { count: "exact", head: true }),
      supabase
        .from("analytics_sessions")
        .select("*", { count: "exact", head: true }),
    ]);

  return (
    <div>
      <h1 style={{ fontFamily: "var(--font-syne, sans-serif)" }}>Dashboard</h1>
      <div className="admin-grid" style={{ marginTop: "1.5rem" }}>
        <div className="admin-card">
          <p className="muted">Products</p>
          <p className="stat-value">{products ?? 0}</p>
          <Link href="/admin/products">Manage →</Link>
        </div>
        <div className="admin-card">
          <p className="muted">Clients</p>
          <p className="stat-value">{clients ?? 0}</p>
          <Link href="/admin/clients">Manage →</Link>
        </div>
        <div className="admin-card">
          <p className="muted">Sessions</p>
          <p className="stat-value">{sessions ?? 0}</p>
          <Link href="/admin/analytics">Analytics →</Link>
        </div>
      </div>
    </div>
  );
}
