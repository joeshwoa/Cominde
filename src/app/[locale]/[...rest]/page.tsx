import { notFound } from "next/navigation";

/** Unknown URLs inside a locale render the localized 404 with the site layout. */
export default function CatchAll() {
  notFound();
}
