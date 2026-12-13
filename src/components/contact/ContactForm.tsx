"use client";

import { FormEvent, useState } from "react";
import { useLocale, useTranslations } from "next-intl";

export function ContactForm() {
  const t = useTranslations("contact");
  const locale = useLocale();
  const [status, setStatus] = useState<"idle" | "sending" | "ok" | "err">(
    "idle",
  );

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus("sending");
    const form = e.currentTarget;
    const data = new FormData(form);

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: data.get("name"),
          email: data.get("email"),
          message: data.get("message"),
          locale,
        }),
      });
      if (!res.ok) throw new Error("fail");
      setStatus("ok");
      form.reset();
    } catch {
      setStatus("err");
    }
  }

  return (
    <form className="contact-form" onSubmit={onSubmit}>
      <label>
        <span>{t("name")}</span>
        <input name="name" required autoComplete="name" />
      </label>
      <label>
        <span>{t("email")}</span>
        <input name="email" type="email" required autoComplete="email" />
      </label>
      <label>
        <span>{t("message")}</span>
        <textarea name="message" rows={6} required />
      </label>
      <button
        type="submit"
        className="btn btn-primary"
        disabled={status === "sending"}
        data-cta="contact-submit"
      >
        {status === "sending" ? t("sending") : t("submit")}
      </button>
      {status === "ok" && <p className="form-status ok">{t("success")}</p>}
      {status === "err" && <p className="form-status err">{t("error")}</p>}
    </form>
  );
}
