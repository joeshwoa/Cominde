import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import { z } from "zod";
import { createServiceClient } from "@/lib/supabase/service";
import { SITE_EMAIL } from "@/lib/site";

const schema = z.object({
  name: z.string().min(1).max(120),
  email: z.string().email().max(200),
  message: z.string().min(1).max(5000),
  locale: z.string().max(10).optional(),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
    }

    const { name, email, message, locale = "en" } = parsed.data;
    if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
      console.error("contact api: missing SUPABASE_SERVICE_ROLE_KEY");
      return NextResponse.json(
        { error: "Server misconfigured" },
        { status: 500 },
      );
    }

    const supabase = createServiceClient();

    const { error: dbError } = await supabase.from("contact_submissions").insert({
      name,
      email,
      message,
      locale,
    });

    if (dbError) {
      console.error("contact insert", dbError.message);
      return NextResponse.json({ error: "Database error" }, { status: 500 });
    }

    const resendKey = process.env.RESEND_API_KEY;
    if (resendKey) {
      const resend = new Resend(resendKey);
      const from = process.env.RESEND_FROM || `Cominde <${SITE_EMAIL}>`;
      const to = process.env.CONTACT_TO_EMAIL || SITE_EMAIL;

      await resend.emails.send({
        from,
        to: [to],
        replyTo: email,
        subject: `New contact from ${name}`,
        text: `Name: ${name}\nEmail: ${email}\nLocale: ${locale}\n\n${message}`,
      });

      if (process.env.CONTACT_AUTOREPLY !== "false") {
        await resend.emails.send({
          from,
          to: [email],
          subject: "We received your message — Cominde",
          text: `Hi ${name},\n\nThanks for reaching out to Cominde. We received your message and will reply soon.\n\n— Cominde\n${SITE_EMAIL}`,
        });
      }
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("contact api", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
