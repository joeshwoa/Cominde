import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

async function upsertClient(formData: FormData) {
  "use server";
  const supabase = await createClient();
  const id = String(formData.get("id") || "");
  const payload = {
    slug: String(formData.get("slug") || ""),
    client_name: String(formData.get("client_name") || ""),
    name: String(formData.get("name") || ""),
    url: String(formData.get("url") || "") || null,
    sort: Number(formData.get("sort") || 0),
    published: formData.get("published") === "on",
    description_i18n: {
      en: String(formData.get("description_en") || ""),
    },
  };

  if (id) {
    await supabase.from("clients").update(payload).eq("id", id);
  } else {
    await supabase.from("clients").insert(payload);
  }
  revalidatePath("/admin/clients");
  revalidatePath("/en/clients");
}

async function deleteClient(formData: FormData) {
  "use server";
  const supabase = await createClient();
  const id = String(formData.get("id") || "");
  if (id) await supabase.from("clients").delete().eq("id", id);
  revalidatePath("/admin/clients");
  revalidatePath("/en/clients");
}

export default async function AdminClientsPage() {
  const supabase = await createClient();
  const { data: clients } = await supabase
    .from("clients")
    .select("*")
    .order("sort", { ascending: true });

  return (
    <div>
      <h1>Clients</h1>
      <table className="admin-table">
        <thead>
          <tr>
            <th>Client</th>
            <th>Name</th>
            <th>Slug</th>
            <th>Published</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {(clients ?? []).map((c) => (
            <tr key={c.id}>
              <td>{c.client_name}</td>
              <td>{c.name}</td>
              <td>{c.slug}</td>
              <td>{c.published ? "Yes" : "No"}</td>
              <td>
                <form action={deleteClient}>
                  <input type="hidden" name="id" value={c.id} />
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
      <form className="admin-form" action={upsertClient}>
        <input name="id" placeholder="ID (optional for create)" />
        <input name="slug" placeholder="slug" required />
        <input name="client_name" placeholder="client_name" required />
        <input name="name" placeholder="project name" required />
        <input name="url" placeholder="url" />
        <input name="sort" type="number" defaultValue={0} />
        <textarea name="description_en" placeholder="Description (EN)" rows={3} />
        <label>
          <input name="published" type="checkbox" /> Published
        </label>
        <button className="btn btn-primary" type="submit">
          Save client
        </button>
      </form>
    </div>
  );
}
