import { z } from "zod";

export const adminSchema = z.object({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_-]{4,64}$/, "Use 4–64 letters, numbers, _ or -"),
  password: z.string().min(12, "Use at least 12 characters").max(72),
});

export type AdminInput = z.infer<typeof adminSchema>;
