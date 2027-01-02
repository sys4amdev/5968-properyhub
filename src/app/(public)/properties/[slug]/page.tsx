import Image from "next/image";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  formatLabel,
  formatPrice,
  youtubeId,
} from "@/lib/features/properties/format";
import { PropertyGrid } from "@/lib/features/properties/property-grid";
import { getProperty } from "@/lib/features/properties/queries";
import { getSettings } from "@/lib/features/settings/queries";
import { EnquiryForm } from "@/lib/features/enquiries/enquiry-form";
import { CommentList } from "@/lib/features/comments/comment-list";
import { VisitorForm } from "@/lib/features/subscriptions/visitor-form";
import { ViewTracker } from "@/lib/features/properties/view-tracker";
import { listingJsonLd } from "@/lib/seo/json-ld";
import { pageMetadata } from "@/lib/seo/metadata";
import { SITE_URL } from "@/lib/seo/site";

export async function generateMetadata({
  params,
}: PageProps<"/properties/[slug]">) {
  const data = await getProperty((await params).slug);
  if (!data) return { title: "Property not found", robots: { index: false } };
  const { property, images } = data;
  return pageMetadata({
    title: property.seoTitle ?? property.title,
    description: property.seoDescription ?? property.description.slice(0, 160),
    path: `/properties/${property.slug}`,
    image: images[0]?.url,
  });
}

export default function PropertyPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={<Skeleton className="h-screen w-full" />}>
      <Property params={params} />
    </Suspense>
  );
}

async function Property({ params }: { params: Promise<{ slug: string }> }) {
  const [data, site] = await Promise.all([
    getProperty((await params).slug),
    getSettings(),
  ]);
  if (!data) notFound();
  const { property, images, documents, related } = data;
  const video = youtubeId(property.youtubeUrl);
  const point =
    property.latitude === null
      ? null
      : `${property.latitude},${property.longitude}`;
  const features = [
    [
      "Type",
      `${formatLabel(property.category)} · ${formatLabel(property.type)}`,
    ],
    ["Bedrooms", property.bedrooms],
    ["Bathrooms", property.bathrooms],
    ["Parking", property.parkingSpaces],
    ["Land size", property.landSize && `${Number(property.landSize)} m²`],
    [
      "Building size",
      property.buildingSize && `${Number(property.buildingSize)} m²`,
    ],
  ].filter(([, value]) => value !== null);

  return (
    <article className="grid gap-8">
      <ViewTracker propertyId={property.id} />;
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: listingJsonLd(
            property,
            `${SITE_URL}/properties/${property.slug}`,
            images.map((image) => image.url),
          ),
        }}
      />
      <ul className="grid gap-3 sm:grid-cols-2">
        {images.map((image, index) => (
          <li
            key={image.id}
            className={`relative aspect-4/3 overflow-hidden rounded-xl bg-muted ${index === 0 ? "sm:col-span-2 sm:aspect-video" : ""}`}
          >
            <Image
              src={image.url}
              alt={image.altText || property.title}
              fill
              className="object-cover"
              loading={index === 0 ? "eager" : "lazy"}
              sizes={
                index === 0
                  ? "(min-width: 1152px) 1120px, 100vw"
                  : "(min-width: 640px) 50vw, 100vw"
              }
            />
          </li>
        ))}
      </ul>
      <header className="grid gap-2">
        <Badge className="w-fit">{formatLabel(property.status)}</Badge>
        <h1 className="text-3xl font-semibold tracking-tight">
          {property.title}
        </h1>
        <p className="text-muted-foreground">
          {[
            property.address,
            property.city,
            property.province,
            property.country,
          ]
            .filter(Boolean)
            .join(", ")}
        </p>
        <p className="text-2xl font-semibold">{formatPrice(property)}</p>
      </header>
      <div className="grid gap-8 lg:grid-cols-3">
        <div className="grid content-start gap-8 lg:col-span-2">
          <p className="whitespace-pre-line">{property.description}</p>
          <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            {features.map(([label, value]) => (
              <div key={label}>
                <dt className="text-sm text-muted-foreground">{label}</dt>
                <dd className="font-medium">{value}</dd>
              </div>
            ))}
          </dl>
          {video && (
            <iframe
              className="aspect-video w-full rounded-xl"
              title={`Video of ${property.title}`}
              loading="lazy"
              src={`https://www.youtube-nocookie.com/embed/${video}`}
              allow="encrypted-media; picture-in-picture"
              allowFullScreen
            />
          )}
          {point && (
            <iframe
              className="aspect-video w-full rounded-xl border"
              title="Location map"
              loading="lazy"
              src={`https://maps.google.com/maps?q=${point}&z=15&output=embed`}
            />
          )}
          {property.mapsUrl?.startsWith("https://") && (
            <a
              className="underline"
              href={property.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              Open in Google Maps
            </a>
          )}
          {documents.length > 0 && (
            <section>
              <h2 className="text-xl font-semibold">Documents</h2>
              <ul>
                {documents.map((file) => (
                  <li key={file.id}>
                    <a className="underline" href={file.url}>
                      {file.originalName}
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
        <Card className="h-fit">
          <CardHeader>
            <CardTitle>Contact the agent</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-1 text-sm">
            {[site?.agentName, site?.companyName]
              .filter(Boolean)
              .map((line) => (
                <p key={line}>{line}</p>
              ))}
            {site?.agentPhone && (
              <a className="underline" href={`tel:${site.agentPhone}`}>
                {site.agentPhone}
              </a>
            )}
            {site?.agentEmail && (
              <a className="underline" href={`mailto:${site.agentEmail}`}>
                {site.agentEmail}
              </a>
            )}
            {site?.whatsapp && (
              <a
                className="underline"
                href={`https://wa.me/${site.whatsapp.replace(/\D/g, "")}`}
              >
                WhatsApp
              </a>
            )}
          </CardContent>
        </Card>
      </div>
      <section className="grid max-w-xl gap-4">
        <h2 className="text-xl font-semibold">Send an enquiry</h2>
        <EnquiryForm key={property.id} propertyId={property.id} />
      </section>
      <section className="grid gap-4">
        <h2 className="text-xl font-semibold">Comments</h2>
        <Suspense fallback={<Skeleton className="h-20 w-full" />}>
          <CommentList propertyId={property.id} />
        </Suspense>
        <VisitorForm key={property.id} propertyId={property.id} />
      </section>
      {related.length > 0 && (
        <section className="grid gap-4">
          <h2 className="text-xl font-semibold">Related properties</h2>
          <PropertyGrid items={related} />
        </section>
      )}
    </article>
  );
}
