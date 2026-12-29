import { z } from "zod";

export const enquirySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Enter your name")
    .max(100)
    .regex(/^[^\r\n]+$/, "Enter your name"),
  email: z.email("Enter a valid email").max(254),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[\d\s()-]{6,20}$/, "Enter a valid phone number"),
  message: z.string().trim().min(10, "Write at least 10 characters").max(2000),
  website: z.string().max(200), // Honeypot: people never see this field.
});

export type EnquiryInput = z.infer<typeof enquirySchema>;
