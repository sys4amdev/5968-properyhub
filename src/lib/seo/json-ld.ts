import type { properties } from "@/db/schema";

type Property = typeof properties.$inferSelect;
const units = { week: "WEE", month: "MON", year: "ANN" } as const;

export function listingJsonLd(p: Property, url: string, images: string[]) {
  const onMarket = p.status === "for_sale" || p.status === "for_lease";
  const priced = onMarket && p.pricingMode !== "on_request";

  const data = {
    "@context": "https://schema.org",
    "@type": "RealEstateListing",
    name: p.title,
    url,
    description: p.description || undefined,
    image: images.length ? images : undefined,
    datePosted: p.publishedAt?.toISOString(),
    offers: priced
      ? {
          "@type": "Offer",
          priceSpecification: {
            "@type": "UnitPriceSpecification",
            priceCurrency: "PGK",
            price: p.price ? Number(p.price) : undefined,
            minPrice: p.minPrice ? Number(p.minPrice) : undefined,
            maxPrice: p.maxPrice ? Number(p.maxPrice) : undefined,
            unitCode: p.leasePeriod ? units[p.leasePeriod] : undefined,
          },
        }
      : undefined,
    contentLocation: {
      "@type": "Place",
      address: {
        "@type": "PostalAddress",
        streetAddress: p.address || undefined,
        addressLocality: p.city || undefined,
        addressRegion: p.province,
        addressCountry: "PG",
      },
    },
  };
  // Stops listing text from closing the script tag.
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
