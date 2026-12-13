import Link from "next/link";
import { ReactNode } from "react";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import "../globals.css";

export const metadata = {
  title: "Admin · Cominde",
  robots: { index: false, follow: false },
};

export default async function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <html lang="en">
      <body className="admin">
        <div className="admin-shell">
          <AdminNav />
          {children}
        </div>
      </body>
    </html>
  );
}

async function AdminNav() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  return (
    <nav className="admin-nav">
      <Link href="/admin">Dashboard</Link>
      <Link href="/admin/products">Products</Link>
      <Link href="/admin/clients">Clients</Link>
      <Link href="/admin/analytics">Analytics</Link>
      <form
        action={async () => {
          "use server";
          const sb = await createClient();
          await sb.auth.signOut();
          redirect("/admin/login");
        }}
      >
        <button type="submit" className="btn btn-ghost">
          Sign out
        </button>
      </form>
    </nav>
  );
}
