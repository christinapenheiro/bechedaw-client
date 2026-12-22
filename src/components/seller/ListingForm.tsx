"use client";

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
} from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  CircleAlert,
  ImagePlus,
  Save,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { ApiClientError } from "@/lib/api";
import {
  LISTING_CONDITIONS,
  LISTING_CONDITION_LABELS,
  MAX_LISTING_IMAGES,
  listingFormSchema,
  validateListingImageFile,
  type ListingFormValues,
} from "@/schemas/listing";
import { fetchCategories } from "@/services/categories";
import {
  createListing,
  updateSellerListing,
} from "@/services/listings";
import { uploadPublicImage } from "@/services/uploads";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type {
  Category,
  ListingCondition,
  ListingPayload,
  SellerListing,
} from "@/types";

interface ListingFormProps {
  mode: "create" | "edit";
  initialListing?: SellerListing;
  onSaved: (listing: SellerListing) => void | Promise<void>;
}

interface CategoryOption {
  id: string;
  name: string;
}

const MAPPED_FIELDS: (keyof ListingFormValues)[] = [
  "title",
  "description",
  "categoryId",
  "condition",
  "price",
  "city",
  "area",
  "quantity",
];

function isListingCondition(value: string): value is ListingCondition {
  return (LISTING_CONDITIONS as readonly string[]).includes(value);
}

export function ListingForm({
  mode,
  initialListing,
  onSaved,
}: ListingFormProps) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState<string | null>(null);
  const [categoryReloadToken, setCategoryReloadToken] = useState(0);

  const [images, setImages] = useState<string[]>(initialListing?.images ?? []);
  const [imagesError, setImagesError] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [fileInputKey, setFileInputKey] = useState(0);
  const [formError, setFormError] = useState<string | null>(null);

  const categoryRequestIdRef = useRef(0);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ListingFormValues>({
    resolver: zodResolver(listingFormSchema),
    defaultValues: {
      title: initialListing?.title ?? "",
      description: initialListing?.description ?? "",
      categoryId: initialListing?.categoryId ?? "",
      condition: initialListing?.condition ?? "used",
      price: initialListing?.price,
      city: initialListing?.location.city ?? "",
      area: initialListing?.location.area ?? "",
      quantity: initialListing?.quantity ?? 1,
    },
  });

  useEffect(() => {
    const requestId = ++categoryRequestIdRef.current;
    let cancelled = false;

    async function load(): Promise<void> {
      try {
        const result = await fetchCategories(false);
        if (cancelled || requestId !== categoryRequestIdRef.current) return;
        setCategories(result);
        setCategoriesError(null);
      } catch (err) {
        if (cancelled || requestId !== categoryRequestIdRef.current) return;
        setCategoriesError(
          err instanceof ApiClientError
            ? err.message
            : "Unable to load categories."
        );
      } finally {
        if (!cancelled && requestId === categoryRequestIdRef.current) {
          setCategoriesLoading(false);
        }
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [categoryReloadToken]);

  const categoryOptions: CategoryOption[] = categories.map((category) => ({
    id: category.id,
    name: category.name,
  }));
  if (
    initialListing?.category &&
    !categoryOptions.some((option) => option.id === initialListing.categoryId)
  ) {
    categoryOptions.unshift({
      id: initialListing.categoryId,
      name: `${initialListing.category.name} (inactive)`,
    });
  }

  function retryCategories() {
    setCategoriesLoading(true);
    setCategoriesError(null);
    setCategoryReloadToken((token) => token + 1);
  }

  function removeImage(index: number) {
    setImages((current) => current.filter((_, itemIndex) => itemIndex !== index));
    setImagesError(null);
  }

  async function handleFilesSelected(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    setFileInputKey((key) => key + 1);
    if (files.length === 0) return;

    setUploadError(null);
    setImagesError(null);

    const remaining = MAX_LISTING_IMAGES - images.length;
    if (remaining <= 0) {
      setImagesError(`You can upload at most ${MAX_LISTING_IMAGES} images.`);
      return;
    }

    for (const file of files) {
      const validationError = validateListingImageFile(file);
      if (validationError) {
        setUploadError(`${file.name}: ${validationError}`);
        return;
      }
    }

    if (files.length > remaining) {
      setUploadError(
        `You can add ${remaining} more ${remaining === 1 ? "image" : "images"} (maximum ${MAX_LISTING_IMAGES}).`
      );
      return;
    }

    setUploading(true);
    try {
      for (const file of files) {
        const uploaded = await uploadPublicImage(file);
        setImages((current) => [...current, uploaded.url]);
      }
    } catch (err) {
      setUploadError(
        err instanceof ApiClientError
          ? err.message
          : "Could not upload the image. Please try again."
      );
    } finally {
      setUploading(false);
    }
  }

  async function submit(values: ListingFormValues) {
    setFormError(null);
    setUploadError(null);

    if (images.length < 1) {
      setImagesError("Add at least one product image.");
      return;
    }
    if (images.length > MAX_LISTING_IMAGES) {
      setImagesError(`A listing can have at most ${MAX_LISTING_IMAGES} images.`);
      return;
    }
    setImagesError(null);

    const trimmedArea = values.area.trim();
    const payload: ListingPayload = {
      title: values.title.trim(),
      description: values.description.trim(),
      images,
      price: values.price,
      categoryId: values.categoryId,
      condition: isListingCondition(values.condition) ? values.condition : "used",
      location: {
        city: values.city.trim(),
        ...(trimmedArea ? { area: trimmedArea } : {}),
      },
      quantity: values.quantity,
    };

    try {
      const saved =
        mode === "create" || !initialListing
          ? await createListing(payload)
          : await updateSellerListing(initialListing.id, payload);

      if (mode === "create") {
        toast.success("Listing submitted for review.");
      } else if (
        initialListing &&
        initialListing.approvalStatus !== "pending" &&
        saved.approvalStatus === "pending"
      ) {
        toast.success("Listing updated and sent back for admin review.");
      } else {
        toast.success("Listing updated.");
      }

      await onSaved(saved);
    } catch (error) {
      if (error instanceof ApiClientError) {
        if (error.details && error.details.length > 0) {
          let mapped = false;
          for (const detail of error.details) {
            if (MAPPED_FIELDS.includes(detail.field as keyof ListingFormValues)) {
              setError(detail.field as keyof ListingFormValues, {
                type: "server",
                message: detail.message,
              });
              mapped = true;
            } else if (detail.field === "location.city") {
              setError("city", { type: "server", message: detail.message });
              mapped = true;
            } else if (detail.field === "location.area") {
              setError("area", { type: "server", message: detail.message });
              mapped = true;
            } else if (detail.field === "images" || detail.field.startsWith("images.")) {
              setImagesError(detail.message);
              mapped = true;
            }
          }
          if (mapped) return;
        }
        setFormError(error.message);
        return;
      }
      setFormError(
        "Could not save the listing right now. Please check your connection and try again."
      );
    }
  }

  const busy = isSubmitting;
  const canUploadMore = images.length < MAX_LISTING_IMAGES && !uploading;
  const needsReviewNotice =
    mode === "edit" &&
    initialListing &&
    (initialListing.approvalStatus === "approved" ||
      initialListing.approvalStatus === "rejected");

  return (
    <form
      onSubmit={handleSubmit(submit)}
      noValidate
      className="rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-8"
    >
      <div className="mb-6">
        <h2 className="text-lg font-bold text-foreground">
          {mode === "create" ? "Listing details" : "Edit listing"}
        </h2>
        <p className="mt-1 text-sm text-muted">
          Describe your item clearly and add up to {MAX_LISTING_IMAGES} photos.
          Prices are in Bangladeshi Taka (BDT).
        </p>
      </div>

      {formError ? (
        <div
          role="alert"
          className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-800"
        >
          <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{formError}</span>
        </div>
      ) : null}

      {mode === "edit" &&
      initialListing?.approvalStatus === "rejected" &&
      initialListing.rejectionReason ? (
        <div className="mb-5 rounded-2xl border border-red-200 bg-red-50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-red-700">
            Rejected by moderation
          </p>
          <p className="mt-1 text-sm leading-relaxed text-red-900">
            {initialListing.rejectionReason}
          </p>
          <p className="mt-2 text-xs text-red-800">
            Update the listing and save it to resubmit it for admin review.
          </p>
        </div>
      ) : null}

      {needsReviewNotice && initialListing?.approvalStatus === "approved" ? (
        <div className="mb-5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-relaxed text-amber-900">
          Changing the title, description, images, category, or condition sends
          this approved listing back to admin review. Price, quantity, and
          location updates stay live immediately.
        </div>
      ) : null}

      <div className="space-y-5">
        <Field
          id="listing-title"
          label="Title"
          required
          error={errors.title?.message}
        >
          <Input
            id="listing-title"
            placeholder="e.g. iPhone 13 128GB — good condition"
            invalid={Boolean(errors.title)}
            aria-describedby={errors.title ? "listing-title-error" : undefined}
            {...register("title")}
          />
        </Field>

        <Field
          id="listing-description"
          label="Description"
          required
          error={errors.description?.message}
          hint="Mention condition details, accessories included, and anything a buyer should know."
        >
          <Textarea
            id="listing-description"
            rows={5}
            placeholder="Describe the item, its condition, and what is included."
            invalid={Boolean(errors.description)}
            aria-describedby={
              errors.description ? "listing-description-error" : undefined
            }
            {...register("description")}
          />
        </Field>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field
            id="listing-category"
            label="Category"
            required
            error={
              errors.categoryId?.message ??
              (categoriesError ? categoriesError : undefined)
            }
            hint={
              categoriesLoading
                ? "Loading categories…"
                : categoriesError
                  ? undefined
                  : "Choose the category that best fits your item."
            }
          >
            <select
              id="listing-category"
              disabled={categoriesLoading || Boolean(categoriesError)}
              aria-invalid={Boolean(errors.categoryId) || undefined}
              className="h-11 w-full rounded-xl border border-border bg-card px-3.5 text-sm text-foreground shadow-sm transition-colors focus-visible:border-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15 disabled:cursor-not-allowed disabled:bg-card-muted disabled:opacity-70"
              {...register("categoryId")}
            >
              <option value="">
                {categoriesLoading ? "Loading categories…" : "Select a category"}
              </option>
              {categoryOptions.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.name}
                </option>
              ))}
            </select>
            {categoriesError ? (
              <button
                type="button"
                onClick={retryCategories}
                className="mt-1.5 text-xs font-semibold text-primary underline-offset-4 hover:underline"
              >
                Try loading categories again
              </button>
            ) : null}
          </Field>

          <Field
            id="listing-condition"
            label="Condition"
            required
            error={errors.condition?.message}
          >
            <select
              id="listing-condition"
              aria-invalid={Boolean(errors.condition) || undefined}
              className="h-11 w-full rounded-xl border border-border bg-card px-3.5 text-sm text-foreground shadow-sm transition-colors focus-visible:border-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15"
              {...register("condition")}
            >
              {LISTING_CONDITIONS.map((condition) => (
                <option key={condition} value={condition}>
                  {LISTING_CONDITION_LABELS[condition]}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field
            id="listing-price"
            label="Price (BDT)"
            required
            error={errors.price?.message}
            hint="Enter the full price in Bangladeshi Taka."
          >
            <Input
              id="listing-price"
              type="number"
              min="1"
              step="1"
              inputMode="numeric"
              placeholder="e.g. 45000"
              invalid={Boolean(errors.price)}
              aria-describedby={errors.price ? "listing-price-error" : undefined}
              {...register("price", { valueAsNumber: true })}
            />
          </Field>

          <Field
            id="listing-quantity"
            label="Quantity"
            required
            error={errors.quantity?.message}
            hint="How many identical units are available?"
          >
            <Input
              id="listing-quantity"
              type="number"
              min="1"
              step="1"
              inputMode="numeric"
              invalid={Boolean(errors.quantity)}
              aria-describedby={
                errors.quantity ? "listing-quantity-error" : undefined
              }
              {...register("quantity", { valueAsNumber: true })}
            />
          </Field>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field
            id="listing-city"
            label="City / District"
            required
            error={errors.city?.message}
          >
            <Input
              id="listing-city"
              placeholder="e.g. Dhaka"
              invalid={Boolean(errors.city)}
              aria-describedby={errors.city ? "listing-city-error" : undefined}
              {...register("city")}
            />
          </Field>

          <Field
            id="listing-area"
            label="Area"
            error={errors.area?.message}
            hint="Neighbourhood or upazila, if relevant."
          >
            <Input
              id="listing-area"
              placeholder="e.g. Dhanmondi"
              invalid={Boolean(errors.area)}
              aria-describedby={errors.area ? "listing-area-error" : undefined}
              {...register("area")}
            />
          </Field>
        </div>

        <Field
          id="listing-images"
          label="Product images"
          required
          error={imagesError ?? uploadError ?? undefined}
          hint={`Add 1–${MAX_LISTING_IMAGES} photos. JPEG, PNG, or WebP, up to 5 MB each. The first image is the cover.`}
        >
          <div className="rounded-2xl border border-dashed border-border bg-card-muted/40 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label
                htmlFor="listing-images-input"
                aria-disabled={!canUploadMore}
                className={
                  canUploadMore
                    ? "inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-semibold text-foreground shadow-sm transition-colors hover:bg-card-muted focus-within:ring-4 focus-within:ring-primary/20"
                    : "inline-flex h-10 cursor-not-allowed items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-semibold text-muted opacity-70"
                }
              >
                {uploading ? (
                  <span
                    aria-hidden="true"
                    className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
                  />
                ) : (
                  <Upload className="h-4 w-4" aria-hidden="true" />
                )}
                {uploading
                  ? "Uploading…"
                  : images.length >= MAX_LISTING_IMAGES
                    ? "Maximum images reached"
                    : "Upload images"}
                <input
                  key={fileInputKey}
                  id="listing-images-input"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                  multiple
                  disabled={!canUploadMore}
                  className="sr-only"
                  aria-describedby={
                    imagesError || uploadError
                      ? "listing-images-error"
                      : "listing-images-hint"
                  }
                  onChange={(event) => void handleFilesSelected(event)}
                />
              </label>
              <span className="text-xs font-medium text-muted">
                {images.length}/{MAX_LISTING_IMAGES} images added
              </span>
            </div>

            {images.length === 0 ? (
              <div className="mt-4 flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-card px-4 py-6 text-center">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <ImagePlus className="h-5 w-5" aria-hidden="true" />
                </span>
                <p className="text-sm font-semibold text-foreground">
                  No images yet
                </p>
                <p className="max-w-sm text-xs text-muted">
                  Upload clear photos from different angles. Your listing cannot
                  be submitted until at least one image is added.
                </p>
              </div>
            ) : (
              <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
                {images.map((url, index) => (
                  <li
                    key={`${url}-${index}`}
                    className="relative aspect-square overflow-hidden rounded-2xl border border-border bg-card-muted"
                  >
                    <div
                      role="img"
                      aria-label={`Listing image ${index + 1}`}
                      className="h-full w-full bg-cover bg-center"
                      style={{
                        backgroundImage: `url("${url.replace(/"/g, "%22")}")`,
                      }}
                    />
                    {index === 0 ? (
                      <span className="absolute left-2 top-2 rounded-full bg-stone-900/80 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
                        Cover
                      </span>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => removeImage(index)}
                      aria-label={`Remove image ${index + 1}`}
                      className="absolute right-2 top-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-stone-900/80 text-white transition-colors hover:bg-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Field>
      </div>

      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-relaxed text-muted">
          {mode === "create"
            ? "New listings are hidden from buyers until an admin approves them."
            : "Saved changes are applied immediately unless re-moderation is required."}
        </p>
        <Button type="submit" loading={busy} disabled={uploading}>
          {!busy ? <Save className="h-4 w-4" aria-hidden="true" /> : null}
          {busy
            ? mode === "create"
              ? "Submitting listing…"
              : "Saving changes…"
            : mode === "create"
              ? "Submit listing"
              : "Save changes"}
        </Button>
      </div>
    </form>
  );
}
