import { z } from "zod";

function isValidHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export const profileFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name is required")
    .max(100, "Name must be at most 100 characters"),
  phone: z
    .string()
    .trim()
    .max(30, "Phone number is too long")
    .refine(
      (value) => value === "" || value.length >= 6,
      "Phone number is too short"
    ),
  address: z.string().trim().max(200, "Address must be at most 200 characters"),
  profileImage: z
    .string()
    .trim()
    .max(500, "Image URL is too long")
    .refine(
      (value) => value === "" || isValidHttpUrl(value),
      "Enter a valid image URL starting with http:// or https://"
    ),
  businessName: z
    .string()
    .trim()
    .max(100, "Business name must be at most 100 characters"),
  businessDescription: z
    .string()
    .trim()
    .max(1000, "Business description must be at most 1000 characters"),
});

export type ProfileFormValues = z.infer<typeof profileFormSchema>;
