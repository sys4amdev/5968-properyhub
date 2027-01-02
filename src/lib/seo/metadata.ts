import "server-only";
import type { Metadata } from "next";
import { getSettings } from "@/lib/features/settings/queries";
import { SITE_NAME } from "./site";

type Options = {
  title?: string;
  description?: string | null;
  path?: string;
  image?: string | null;
};

// A page's own values win over the defaults from Settings.
export async function pageMetadata({
  title,
  description,
  path,
  image,
}: Options): Promise<Metadata> {
  const site = await getSettings();
  const heading = title ?? site?.seoTitle ?? SITE_NAME;
  const summary =
    description ||
    site?.seoDescription ||
    "Property for sale and lease in Papua New Guinea.";
  const picture = image ?? site?.ogImageKey;

  return {
    title: title ?? { absolute: heading },
    description: summary,
    alternates: path ? { canonical: path } : undefined,
    openGraph: {
      title: heading,
      description: summary,
      url: path,
      siteName: SITE_NAME,
      type: "website",
      images: picture ? [picture] : undefined,
    },
  };
}
