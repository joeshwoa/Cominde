import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createServiceClient } from "@/lib/supabase/service";

const sessionStart = z.object({
  kind: z.literal("session_start"),
  sessionId: z.string().uuid(),
  locale: z.string().optional(),
  landingPath: z.string().optional(),
  referrer: z.string().nullable().optional(),
  device: z.string().optional(),
});

const heartbeat = z.object({
  kind: z.literal("heartbeat"),
  sessionId: z.string().uuid(),
  durationMs: z.number().int().nonnegative(),
  path: z.string().optional(),
});

const eventSchema = z.object({
  kind: z.literal("event"),
  sessionId: z.string().uuid(),
  type: z.enum([
    "pageview",
    "click",
    "scroll_depth",
    "section_view",
    "cta",
    "outbound",
    "heartbeat",
  ]),
  path: z.string().optional(),
  meta: z.record(z.string(), z.unknown()).optional(),
});

export async function POST(request: NextRequest) {
  try {
    if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
      return NextResponse.json({ ok: true, skipped: true });
    }

    const body = await request.json();
    const supabase = createServiceClient();

    const start = sessionStart.safeParse(body);
    if (start.success) {
      const d = start.data;
      await supabase.from("analytics_sessions").upsert(
        {
          session_id: d.sessionId,
          locale: d.locale,
          landing_path: d.landingPath,
          referrer: d.referrer,
          device: d.device,
          last_seen_at: new Date().toISOString(),
        },
        { onConflict: "session_id" },
      );
      return NextResponse.json({ ok: true });
    }

    const beat = heartbeat.safeParse(body);
    if (beat.success) {
      const d = beat.data;
      await supabase
        .from("analytics_sessions")
        .update({
          last_seen_at: new Date().toISOString(),
          duration_ms: d.durationMs,
        })
        .eq("session_id", d.sessionId);

      await supabase.from("analytics_events").insert({
        session_id: d.sessionId,
        type: "heartbeat",
        path: d.path,
        meta: { durationMs: d.durationMs },
      });
      return NextResponse.json({ ok: true });
    }

    const event = eventSchema.safeParse(body);
    if (event.success) {
      const d = event.data;
      await supabase.from("analytics_sessions").upsert(
        {
          session_id: d.sessionId,
          last_seen_at: new Date().toISOString(),
        },
        { onConflict: "session_id" },
      );
      await supabase.from("analytics_events").insert({
        session_id: d.sessionId,
        type: d.type,
        path: d.path,
        meta: d.meta ?? {},
      });
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  } catch (error) {
    console.error("analytics api", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
