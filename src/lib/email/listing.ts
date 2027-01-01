import "server-only";
import type { properties } from "@/db/schema";
import { formatPrice } from "@/lib/features/properties/format";
import { unsubscribeToken } from "@/lib/features/subscriptions/token";

const escape = (value: string) =>
  value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function listingEmail(
  property: typeof properties.$inferSelect,
  imageUrl: string | null,
  subscriptionId: string,
) {
  const base = process.env.NEXT_PUBLIC_APP_URL;
  const link = `${base}/properties/${property.slug}`;
  const unsubscribe = `${base}/unsubscribe?token=${unsubscribeToken(subscriptionId)}`;
  const price = formatPrice(property);

  return {
    subject: `New property: ${property.title.replace(/[\r\n]+/g, " ")}`,
    text: `${property.title}\n${price}\n${link}\n\nUnsubscribe: ${unsubscribe}`,
    html: `${imageUrl ? `<img src="${escape(imageUrl)}" alt="" width="560" style="max-width:100%">` : ""}
<h1>${escape(property.title)}</h1><p>${escape(price)}</p>
<p><a href="${escape(link)}">View property</a></p>
<p><a href="${escape(unsubscribe)}">Unsubscribe</a></p>`,
  };
}
