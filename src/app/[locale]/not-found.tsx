import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

export default async function NotFound() {
  const t = await getTranslations("detail");
  return (
    <div className="page detail detail--notfound">
      <p className="eyebrow">404</p>
      <h1>{t("notFoundTitle")}</h1>
      <p className="muted">{t("notFoundBody")}</p>
      <div className="detail__actions">
        <Link href="/" className="btn btn-primary">{t("goHome")}</Link>
        <Link href="/products" className="btn btn-ghost">{t("backProducts")}</Link>
      </div>
    </div>
  );
}
