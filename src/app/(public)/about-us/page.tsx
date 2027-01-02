import { Suspense } from "react";
import { getSettings } from "@/lib/features/settings/queries";
import { pageMetadata } from "@/lib/seo/metadata";

export const generateMetadata = () =>
  pageMetadata({ title: "About", path: "/about" });

export default function AboutPage() {
  return (
    <div className="grid max-w-3xl gap-6">
      <h1 className="text-3xl font-semibold tracking-tight">About us</h1>
      <Suspense fallback={<p role="status">Loading…</p>}>
        <AboutContent />
      </Suspense>
    </div>
  );
}

async function AboutContent() {
  const site = await getSettings();
  const sections = [
    ["Profile", site?.aboutProfile],
    ["Mission", site?.mission],
    ["Vision", site?.vision],
    ["Values", site?.companyValues],
    ["Experience", site?.experience],
    ["Why choose us", site?.whyChooseUs],
  ].filter(([, text]) => text);

  if (!sections.length)
    return (
      <p className="text-muted-foreground">
        Company information is coming soon.
      </p>
    );
  return sections.map(([title, text]) => (
    <section key={title}>
      <h2 className="text-xl font-semibold">{title}</h2>
      <p className="whitespace-pre-line">{text}</p>
    </section>
  ));
}
