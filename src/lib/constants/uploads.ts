export const UPLOAD_RULES = {
  image: {
    maxBytes: 5 * 1024 * 1024,
    types: ["image/png", "image/jpeg", "image/webp"],
  },
  document: {
    maxBytes: 10 * 1024 * 1024,
    types: [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ],
  },
} as const;

export const MAX_IMAGES = 6;
export type UploadKind = keyof typeof UPLOAD_RULES;
