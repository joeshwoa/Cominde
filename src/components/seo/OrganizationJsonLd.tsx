import { getPublishedClients, getPublishedProducts } from "@/lib/content";
import {
  SITE_EMAIL,
  SITE_NAME,
  SITE_URL,
  absoluteUrl,
  isPublicOutboundUrl,
} from "@/lib/site";
import { locales } from "@/i18n/routing";
import { brandAssetUrl } from "@/lib/types";

export async function OrganizationJsonLd() {
  const [products, clients] = await Promise.all([
    getPublishedProducts(),
    getPublishedClients(),
  ]);

  const organizationId = `${SITE_URL}/#organization`;
  const websiteId = `${SITE_URL}/#website`;

  const clientItems = clients.map((client, index) => {
    const item: Record<string, unknown> = {
      "@type": "ListItem",
      position: index + 1,
      name: client.client_name,
      description: client.name,
    };
    if (isPublicOutboundUrl(client.url)) {
      item.url = client.url;
    }
    const icon = brandAssetUrl(client.icon_path);
    if (icon) {
      item.image = icon.startsWith("http") ? icon : absoluteUrl(icon);
    }
    return item;
  });

  const productItems = products.map((product, index) => {
    const item: Record<string, unknown> = {
      "@type": "ListItem",
      position: index + 1,
      name: product.name,
      description: product.description_i18n?.en || product.name,
    };
    if (isPublicOutboundUrl(product.url)) {
      item.url = product.url;
    }
    const icon = brandAssetUrl(product.icon_path);
    if (icon) {
      item.image = icon.startsWith("http") ? icon : absoluteUrl(icon);
    }
    return item;
  });

  const graph: Record<string, unknown>[] = [
    {
      "@type": "Organization",
      "@id": organizationId,
      name: SITE_NAME,
      url: SITE_URL,
      logo: {
        "@type": "ImageObject",
        url: absoluteUrl("/brand/cominde-mark.png"),
        width: 512,
        height: 512,
      },
      image: absoluteUrl("/brand/cominde-mark.png"),
      email: SITE_EMAIL,
      description:
        "Cominde is a global design and development agency based in Cairo, Egypt — building software products, brands, and digital experiences for ambitious teams.",
      address: {
        "@type": "PostalAddress",
        addressLocality: "Cairo",
        addressCountry: "EG",
      },
      areaServed: ["EG", "Worldwide"],
      knowsAbout: [
        "software development",
        "product design",
        "digital agency",
        "web development",
        "mobile apps",
        "brand systems",
      ],
      sameAs: [],
    },
    {
      "@type": "WebSite",
      "@id": websiteId,
      url: SITE_URL,
      name: SITE_NAME,
      description:
        "Cominde — digital agency and software studio shaping products, brands, and experiences.",
      publisher: { "@id": organizationId },
      inLanguage: [...locales],
    },
  ];

  if (clientItems.length > 0) {
    graph.push({
      "@type": "ItemList",
      "@id": `${SITE_URL}/#clients`,
      name: "Cominde clients",
      description:
        "Selected partnerships — including Fixer and Vezeeta — where Cominde designs and ships digital products.",
      numberOfItems: clientItems.length,
      itemListElement: clientItems,
    });
  }

  if (productItems.length > 0) {
    graph.push({
      "@type": "ItemList",
      "@id": `${SITE_URL}/#products`,
      name: "Cominde products",
      description:
        "Software products designed and built by Cominde — including AIPT, a free AI personal trainer.",
      numberOfItems: productItems.length,
      itemListElement: productItems,
    });
  }

  const data = {
    "@context": "https://schema.org",
    "@graph": graph,
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}
