import { z } from "zod";

export const sellerApplicationFormSchema = z.object({
  businessName: z
    .string()
    .trim()
    .min(2, "Business name must be at least 2 characters")
    .max(100, "Business name must be at most 100 characters"),
  businessDescription: z
    .string()
    .trim()
    .min(10, "Business description must be at least 10 characters")
    .max(1000, "Business description must be at most 1000 characters"),
});

export type SellerApplicationFormValues = z.infer<
  typeof sellerApplicationFormSchema
>;

export const NID_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "application/pdf",
] as const;

export const MAX_NID_FILE_BYTES = 5 * 1024 * 1024;
