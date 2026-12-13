import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

async function upsertProduct(formData: FormData) {
  "use server";
  const supabase = await createClient();
  const id = String(formData.get("id") || "");
  const payload = {
    slug: String(formData.get("slug") || ""),
    name: String(formData.get("name") || ""),
    url: String(formData.get("url") || "") || null,
    sort: Number(formData.get("sort") || 0),
    published: formData.get("published") === "on",
    description_i18n: {
      en: String(formData.get("description_en") || ""),
    },
  };

  if (id) {
    await supabase.from("products").update(payload).eq("id", id);
  } else {
    await supabase.from("products").insert(payload);
  }
  revalidatePath("/admin/products");
  revalidatePath("/en/products");
}

async function deleteProduct(formData: FormData) {
  "use server";
  const supabase = await createClient();
  const id = String(formData.get("id") || "");
  if (id) await supabase.from("products").delete().eq("id", id);
  revalidatePath("/admin/products");
  revalidatePath("/en/products");
}

export default async function AdminProductsPage() {
  const supabase = await createClient();
  const { data: products } = await supabase
    .from("products")
    .select("*")
    .order("sort", { ascending: true });

  return (
    <div>
      <h1>Products</h1>
      <table className="admin-table">
        <thead>
          <tr>
            <th>Name</th>
            <th>Slug</th>
            <th>Published</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {(products ?? []).map((p) => (
            <tr key={p.id}>
              <td>{p.name}</td>
              <td>{p.slug}</td>
              <td>{p.published ? "Yes" : "No"}</td>
              <td>
                <form action={deleteProduct}>
                  <input type="hidden" name="id" value={p.id} />
                  <button type="submit" className="btn btn-ghost">
                    Delete
                  </button>
                </form>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2 style={{ marginTop: "2rem" }}>Add / update</h2>
      <p className="muted">Leave ID empty to create. Set ID to update.</p>
      <form className="admin-form" action={upsertProduct}>
        <input name="id" placeholder="ID (optional for create)" />
        <input name="slug" placeholder="slug" required />
        <input name="name" placeholder="name" required />
        <input name="url" placeholder="url" />
        <input name="sort" type="number" defaultValue={0} />
        <textarea name="description_en" placeholder="Description (EN)" rows={3} />
        <label>
          <input name="published" type="checkbox" /> Published
        </label>
        <button className="btn btn-primary" type="submit">
          Save product
        </button>
      </form>
    </div>
  );
}
