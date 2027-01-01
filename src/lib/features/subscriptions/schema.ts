import { z } from "zod";

const oneLine = /^[^\r\n]+$/;

export const subscriberSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Enter your name")
    .max(100)
    .regex(oneLine, "Enter your name"),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email("Enter a valid email").max(254)),
  comment: z.string().max(0),
  website: z.string().max(200), // Honeypot
});

export const commentSchema = subscriberSchema.extend({
  comment: z.string().trim().min(3, "Write a comment").max(1000),
});

export type VisitorInput = z.input<typeof commentSchema>;
