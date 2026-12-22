"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CircleAlert, Save } from "lucide-react";
import { ApiClientError } from "@/lib/api";
import { categoryFormSchema, type CategoryFormValues } from "@/schemas/category";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

const DEFAULT_VALUES: CategoryFormValues = {
  name: "",
  description: "",
  image: "",
  isActive: true,
};

interface CategoryFormProps {
  initialValues?: Partial<CategoryFormValues>;
  submitLabel: string;
  submittingLabel?: string;
  resetOnSuccess?: boolean;
  onCancel?: () => void;
  onSubmit: (values: CategoryFormValues) => Promise<void>;
}

const MAPPED_FIELDS: (keyof CategoryFormValues)[] = [
  "name",
  "description",
  "image",
  "isActive",
];

export function CategoryForm({
  initialValues,
  submitLabel,
  submittingLabel = "Saving…",
  resetOnSuccess = false,
  onCancel,
  onSubmit,
}: CategoryFormProps) {
  const [formError, setFormError] = useState<string | null>(null);
  const defaults: CategoryFormValues = { ...DEFAULT_VALUES, ...initialValues };

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CategoryFormValues>({
    resolver: zodResolver(categoryFormSchema),
    defaultValues: defaults,
  });

  async function submit(values: CategoryFormValues) {
    setFormError(null);
    try {
      await onSubmit(values);
      if (resetOnSuccess) reset(defaults);
    } catch (error) {
      if (error instanceof ApiClientError) {
        if (error.details && error.details.length > 0) {
          let mapped = false;
          for (const detail of error.details) {
            if (MAPPED_FIELDS.includes(detail.field as keyof CategoryFormValues)) {
              setError(detail.field as keyof CategoryFormValues, {
                type: "server",
                message: detail.message,
              });
              mapped = true;
            }
          }
          if (mapped) return;
        }
        setFormError(error.message);
        return;
      }
      setFormError("Could not save the category. Please try again.");
    }
  }

  return (
    <form onSubmit={handleSubmit(submit)} noValidate className="space-y-4">
      {formError ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-800"
        >
          <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{formError}</span>
        </div>
      ) : null}

      <Field id="category-name" label="Category name" required error={errors.name?.message}>
        <Input
          id="category-name"
          placeholder="e.g. Electronics"
          invalid={Boolean(errors.name)}
          aria-describedby={errors.name ? "category-name-error" : undefined}
          {...register("name")}
        />
      </Field>

      <Field
        id="category-description"
        label="Description"
        required
        error={errors.description?.message}
      >
        <Textarea
          id="category-description"
          rows={3}
          placeholder="Describe what belongs in this category."
          invalid={Boolean(errors.description)}
          aria-describedby={
            errors.description ? "category-description-error" : undefined
          }
          {...register("description")}
        />
      </Field>

      <Field
        id="category-image"
        label="Image URL"
        required
        error={errors.image?.message}
        hint="Use an https:// link to a category cover image."
      >
        <Input
          id="category-image"
          type="url"
          placeholder="https://example.com/category.jpg"
          invalid={Boolean(errors.image)}
          aria-describedby={errors.image ? "category-image-error" : "category-image-hint"}
          {...register("image")}
        />
      </Field>

      <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-border bg-card-muted/40 px-3.5 py-3 text-sm font-medium text-foreground transition-colors hover:bg-card-muted">
        <input
          type="checkbox"
          className="h-4 w-4 rounded border-border accent-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"
          {...register("isActive")}
        />
        Active — visible to buyers in the category list
      </label>

      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" loading={isSubmitting}>
          {!isSubmitting ? <Save className="h-4 w-4" aria-hidden="true" /> : null}
          {isSubmitting ? submittingLabel : submitLabel}
        </Button>
        {onCancel ? (
          <Button
            type="button"
            variant="outline"
            disabled={isSubmitting}
            onClick={onCancel}
          >
            Cancel
          </Button>
        ) : null}
      </div>
    </form>
  );
}
