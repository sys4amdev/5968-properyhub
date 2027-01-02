import { Suspense } from "react";
import { EnquiryForm } from "@/lib/features/enquiries/enquiry-form";
import { getSettings } from "@/lib/features/settings/queries";
import { pageMetadata } from "@/lib/seo/metadata";
export const generateMetadata = () =>
  pageMetadata({ title: "About", path: "/about" });

export default function ContactPage() {
  return (
    <div className="grid gap-8">
      <h1 className="text-3xl font-semibold tracking-tight">Contact us</h1>
      <div className="grid gap-8 md:grid-cols-2">
        <EnquiryForm />
        <Suspense fallback={<p role="status">Loading…</p>}>
          <ContactDetails />
        </Suspense>
      </div>
    </div>
  );
}

async function ContactDetails() {
  const site = await getSettings();
  return (
    <div className="grid content-start gap-3">
      {site?.address && <p className="whitespace-pre-line">{site.address}</p>}
      {site?.phone && (
        <a className="underline" href={`tel:${site.phone}`}>
          {site.phone}
        </a>
      )}
      {site?.email && (
        <a className="underline" href={`mailto:${site.email}`}>
          {site.email}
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
      {Object.entries(site?.socialLinks ?? {}).map(([name, url]) => (
        <a
          key={name}
          className="capitalize underline"
          href={url}
          target="_blank"
          rel="noopener noreferrer"
        >
          {name}
        </a>
      ))}
      {site?.businessHours && (
        <p className="whitespace-pre-line">{site.businessHours}</p>
      )}
      {site?.address && (
        <iframe
          className="aspect-video w-full rounded-xl border"
          title="Office location"
          loading="lazy"
          src={`https://maps.google.com/maps?q=${encodeURIComponent(site.address)}&output=embed`}
        />
      )}
      {site?.mapsUrl?.startsWith("https://") && (
        <a
          className="underline"
          href={site.mapsUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          Open in Google Maps
        </a>
      )}
    </div>
  );
}
