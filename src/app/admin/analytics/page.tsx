import { createClient } from "@/lib/supabase/server";

export default async function AdminAnalyticsPage() {
  const supabase = await createClient();

  const since = new Date();
  since.setDate(since.getDate() - 30);

  const [{ data: sessions }, { data: events }] = await Promise.all([
    supabase
      .from("analytics_sessions")
      .select("session_id, locale, landing_path, duration_ms, started_at, device")
      .gte("started_at", since.toISOString())
      .order("started_at", { ascending: false })
      .limit(500),
    supabase
      .from("analytics_events")
      .select("type, path, meta, created_at")
      .gte("created_at", since.toISOString())
      .limit(2000),
  ]);

  const sessionList = sessions ?? [];
  const eventList = events ?? [];

  const visits = sessionList.length;
  const avgDuration =
    visits === 0
      ? 0
      : Math.round(
          sessionList.reduce((sum, s) => sum + (s.duration_ms || 0), 0) / visits,
        );

  const pageviews = eventList.filter((e) => e.type === "pageview");
  const topPages = rank(
    pageviews.map((e) => e.path || "/"),
  );
  const ctas = eventList.filter((e) => e.type === "cta");
  const topCtas = rank(
    ctas.map((e) => String((e.meta as { cta?: string } | null)?.cta || "unknown")),
  );
  const locales = rank(sessionList.map((s) => s.locale || "unknown"));

  return (
    <div>
      <h1>Analytics</h1>
      <p className="muted">Last 30 days · first-party tracker</p>

      <div className="admin-grid" style={{ marginTop: "1.5rem" }}>
        <div className="admin-card">
          <p className="muted">Sessions</p>
          <p className="stat-value">{visits}</p>
        </div>
        <div className="admin-card">
          <p className="muted">Avg duration</p>
          <p className="stat-value">{formatDuration(avgDuration)}</p>
        </div>
        <div className="admin-card">
          <p className="muted">Pageviews</p>
          <p className="stat-value">{pageviews.length}</p>
        </div>
        <div className="admin-card">
          <p className="muted">CTA clicks</p>
          <p className="stat-value">{ctas.length}</p>
        </div>
      </div>

      <div className="admin-grid" style={{ marginTop: "1.5rem" }}>
        <RankCard title="Top pages" rows={topPages} />
        <RankCard title="Top CTAs" rows={topCtas} />
        <RankCard title="Locales" rows={locales} />
      </div>
    </div>
  );
}

function rank(values: string[]) {
  const map = new Map<string, number>();
  for (const v of values) map.set(v, (map.get(v) || 0) + 1);
  return [...map.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([label, count]) => ({ label, count }));
}

function formatDuration(ms: number) {
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s}s`;
  return `${Math.floor(s / 60)}m ${s % 60}s`;
}

function RankCard({
  title,
  rows,
}: {
  title: string;
  rows: { label: string; count: number }[];
}) {
  return (
    <div className="admin-card">
      <p className="muted">{title}</p>
      <table className="admin-table">
        <tbody>
          {rows.length === 0 && (
            <tr>
              <td className="muted">No data yet</td>
            </tr>
          )}
          {rows.map((row) => (
            <tr key={row.label}>
              <td>{row.label}</td>
              <td>{row.count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
