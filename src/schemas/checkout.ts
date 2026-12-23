import { z } from "zod";

/**
 * Bangladeshi mobile numbers in local (01XXXXXXXXX) or international
 * (+8801XXXXXXXXX / 8801XXXXXXXXX) format. Mirrors the server-side rule.
 */
export const BD_PHONE_PATTERN = /^(?:\+?880|0)1[3-9]\d{8}$/;

export const checkoutSchema = z.object({
  recipientName: z
    .string()
    .trim()
    .min(2, "Recipient name must be at least 2 characters")
    .max(100, "Recipient name must be at most 100 characters"),
  phone: z
    .string()
    .trim()
    .regex(
      BD_PHONE_PATTERN,
      "Enter a valid Bangladeshi mobile number (e.g. 01700000000)"
    ),
  address: z
    .string()
    .trim()
    .min(5, "Delivery address must be at least 5 characters")
    .max(300, "Delivery address must be at most 300 characters"),
  city: z
    .string()
    .trim()
    .min(2, "City must be at least 2 characters")
    .max(100, "City must be at most 100 characters"),
});

export type CheckoutFormValues = z.infer<typeof checkoutSchema>;
