import { z } from "zod";

// One list drives both the form and its validation.
export const SETTING_FIELDS = [
  ["companyName", "Company name", "text", 150],
  ["email", "Company email", "email", 254],
  ["phone", "Phone", "tel", 30],
  ["whatsapp", "WhatsApp (with country code)", "tel", 30],
  ["address", "Address", "textarea", 300],
  ["businessHours", "Business hours", "textarea", 300],
  ["mapsUrl", "Google Maps link", "url", 500],
  ["agentName", "Agent name", "text", 150],
  ["agentEmail", "Agent email", "email", 254],
  ["agentPhone", "Agent phone", "tel", 30],
  ["homepageIntro", "Homepage introduction", "textarea", 300],
  ["aboutProfile", "Profile", "textarea", 3000],
  ["mission", "Mission", "textarea", 1000],
  ["vision", "Vision", "textarea", 1000],
  ["companyValues", "Values", "textarea", 2000],
  ["experience", "Experience", "textarea", 2000],
  ["whyChooseUs", "Why choose us", "textarea", 2000],
  ["facebook", "Facebook link", "url", 500],
  ["instagram", "Instagram link", "url", 500],
  ["linkedin", "LinkedIn link", "url", 500],
  ["seoTitle", "Default SEO title", "text", 70],
  ["seoDescription", "Default SEO description", "textarea", 160],
  ["ogImageKey", "Default share image link", "url", 500],
] as const;

type Key = (typeof SETTING_FIELDS)[number][0];

const field = (label: string, type: string, max: number) =>
  z
    .string()
    .trim()
    .max(max, `${label} is too long`)
    .refine(
      (v) => !v || type !== "email" || z.email().safeParse(v).success,
      `${label}: enter a valid email`,
    )
    .refine(
      (v) =>
        !v || type !== "url" || (v.startsWith("https://") && URL.canParse(v)),
      `${label}: enter an https link`,
    );

export const settingsSchema = z.object(
  Object.fromEntries(
    SETTING_FIELDS.map(([key, label, type, max]) => [
      key,
      field(label, type, max),
    ]),
  ) as Record<Key, ReturnType<typeof field>>,
);
