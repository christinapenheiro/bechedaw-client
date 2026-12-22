import { z } from "zod";

export const LISTING_CONDITIONS = [
  "new",
  "like-new",
  "used",
  "refurbished",
] as const;

export const LISTING_CONDITION_LABELS: Record<
  (typeof LISTING_CONDITIONS)[number],
  string
> = {
  new: "New",
  "like-new": "Like new",
  used: "Used",
  refurbished: "Refurbished",
};

export const MAX_LISTING_IMAGES = 5;
export const MAX_LISTING_IMAGE_BYTES = 5 * 1024 * 1024;
export const LISTING_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const listingFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Title must be at least 3 characters")
    .max(120, "Title must be at most 120 characters"),
  description: z
    .string()
    .trim()
    .min(10, "Description must be at least 10 characters")
    .max(3000, "Description must be at most 3000 characters"),
  categoryId: z.string().trim().min(1, "Please choose a category"),
  condition: z.enum(LISTING_CONDITIONS, {
    message: "Please choose a condition",
  }),
  price: z
    .number({ message: "Enter a valid price in BDT" })
    .finite("Enter a valid price in BDT")
    .positive("Price must be greater than 0 BDT")
    .max(100_000_000, "Price is too large"),
  city: z
    .string()
    .trim()
    .min(2, "City must be at least 2 characters")
    .max(100, "City must be at most 100 characters"),
  area: z
    .string()
    .trim()
    .max(100, "Area must be at most 100 characters"),
  quantity: z
    .number({ message: "Enter a valid quantity" })
    .int("Quantity must be a whole number")
    .min(1, "Quantity must be at least 1")
    .max(10_000, "Quantity is too large"),
});

export type ListingFormValues = z.infer<typeof listingFormSchema>;

export function validateListingImageFile(file: File): string | null {
  if (file.size === 0) return "The selected file is empty.";
  if (!(LISTING_IMAGE_MIME_TYPES as readonly string[]).includes(file.type)) {
    return "Only JPEG, PNG, or WebP images are accepted.";
  }
  if (file.size > MAX_LISTING_IMAGE_BYTES) {
    return "Image is too large. The maximum size is 5 MB.";
  }
  return null;
}
