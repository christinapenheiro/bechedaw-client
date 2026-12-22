"use client";

import { useState, type ChangeEvent } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CircleAlert, FileUp, Send } from "lucide-react";
import { toast } from "sonner";
import { ApiClientError } from "@/lib/api";
import { formatFileSize } from "@/lib/utils";
import {
  MAX_NID_FILE_BYTES,
  NID_MIME_TYPES,
  sellerApplicationFormSchema,
  type SellerApplicationFormValues,
} from "@/schemas/seller-application";
import { submitSellerApplication } from "@/services/seller-applications";
import { uploadNidDocument } from "@/services/uploads";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { SellerApplication } from "@/types";

interface SellerApplicationFormProps {
  initialBusinessName?: string;
  initialBusinessDescription?: string;
  onSubmitted: (application: SellerApplication) => void | Promise<void>;
}

function validateNidFile(file: File | null): string | null {
  if (!file) return "Please choose your NID or identity document.";
  if (file.size === 0) return "The selected file is empty.";
  if (!(NID_MIME_TYPES as readonly string[]).includes(file.type)) {
    return "Only JPEG, PNG, or PDF files are accepted.";
  }
  if (file.size > MAX_NID_FILE_BYTES) {
    return "File is too large. The maximum size is 5 MB.";
  }
  return null;
}

export function SellerApplicationForm({
  initialBusinessName = "",
  initialBusinessDescription = "",
  onSubmitted,
}: SellerApplicationFormProps) {
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [fileInputKey, setFileInputKey] = useState(0);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SellerApplicationFormValues>({
    resolver: zodResolver(sellerApplicationFormSchema),
    defaultValues: {
      businessName: initialBusinessName,
      businessDescription: initialBusinessDescription,
    },
  });

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0] ?? null;
    setFile(selected);
    setFileError(selected ? validateNidFile(selected) : null);
  }

  function clearFile() {
    setFile(null);
    setFileError(null);
    setFileInputKey((key) => key + 1);
  }

  async function onSubmit(values: SellerApplicationFormValues) {
    setFormError(null);
    const nextFileError = validateNidFile(file);
    if (nextFileError) {
      setFileError(nextFileError);
      return;
    }

    try {
      const uploaded = await uploadNidDocument(file as File);
      const application = await submitSellerApplication({
        businessName: values.businessName,
        businessDescription: values.businessDescription,
        nidOrDocument: uploaded,
      });
      toast.success("Seller application submitted. We will review it shortly.");
      reset({ businessName: "", businessDescription: "" });
      clearFile();
      await onSubmitted(application);
    } catch (error) {
      if (error instanceof ApiClientError) {
        if (error.details && error.details.length > 0) {
          let mapped = false;
          for (const detail of error.details) {
            if (detail.field === "businessName" || detail.field === "businessDescription") {
              setError(detail.field, { type: "server", message: detail.message });
              mapped = true;
            } else if (detail.field.startsWith("nidOrDocument")) {
              setFileError(detail.message);
              mapped = true;
            }
          }
          if (mapped) return;
        }
        setFormError(error.message);
        return;
      }
      setFormError(
        "Could not submit your application right now. Please check your connection and try again."
      );
    }
  }

  const busy = isSubmitting;

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-8"
    >
      <div className="mb-6">
        <h2 className="text-lg font-bold text-foreground">Seller application</h2>
        <p className="mt-1 text-sm text-muted">
          Tell us about your business and upload a clear copy of your National ID
          (NID). Documents are stored privately and only visible to you and
          platform administrators.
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

      <div className="space-y-5">
        <Field
          id="application-business-name"
          label="Business name"
          required
          error={errors.businessName?.message}
        >
          <Input
            id="application-business-name"
            placeholder="e.g. Rahim Electronics"
            invalid={Boolean(errors.businessName)}
            aria-describedby={
              errors.businessName ? "application-business-name-error" : undefined
            }
            {...register("businessName")}
          />
        </Field>

        <Field
          id="application-business-description"
          label="Business description"
          required
          error={errors.businessDescription?.message}
          hint="What do you sell? What should buyers know about your shop?"
        >
          <Textarea
            id="application-business-description"
            rows={4}
            placeholder="Describe the pre-owned goods you plan to sell and a little about your shop."
            invalid={Boolean(errors.businessDescription)}
            aria-describedby={
              errors.businessDescription
                ? "application-business-description-error"
                : "application-business-description-hint"
            }
            {...register("businessDescription")}
          />
        </Field>

        <Field
          id="application-nid"
          label="NID or identity document"
          required
          error={fileError ?? undefined}
          hint="JPEG, PNG, or PDF. Maximum size 5 MB."
        >
          <div className="rounded-2xl border border-dashed border-border bg-card-muted/40 p-4">
            <label
              htmlFor="application-nid"
              className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl px-4 py-5 text-center transition-colors hover:bg-card-muted focus-within:ring-4 focus-within:ring-primary/20"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <FileUp className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="text-sm font-semibold text-foreground">
                {file ? "Choose a different file" : "Click to upload a document"}
              </span>
              <span className="text-xs text-muted">
                Your document is uploaded over an authenticated connection.
              </span>
              <input
                key={fileInputKey}
                id="application-nid"
                type="file"
                accept="image/jpeg,image/png,application/pdf,.jpg,.jpeg,.png,.pdf"
                className="sr-only"
                aria-invalid={Boolean(fileError) || undefined}
                aria-describedby={
                  fileError
                    ? "application-nid-error"
                    : "application-nid-hint"
                }
                onChange={handleFileChange}
              />
            </label>
            {file ? (
              <div className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-card px-3.5 py-2.5 text-sm ring-1 ring-border">
                <span className="min-w-0">
                  <span className="block truncate font-medium text-foreground">
                    {file.name}
                  </span>
                  <span className="text-xs text-muted">
                    {formatFileSize(file.size)}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={clearFile}
                  className="shrink-0 rounded-lg px-2 py-1 text-xs font-semibold text-muted transition-colors hover:bg-card-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"
                >
                  Remove
                </button>
              </div>
            ) : null}
          </div>
        </Field>
      </div>

      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-relaxed text-muted">
          By submitting you confirm the information and document are accurate.
        </p>
        <Button type="submit" loading={busy}>
          {!busy ? <Send className="h-4 w-4" aria-hidden="true" /> : null}
          {busy ? "Submitting application…" : "Submit application"}
        </Button>
      </div>
    </form>
  );
}
