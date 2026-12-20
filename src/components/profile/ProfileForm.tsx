"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Save, ShieldCheck, UserRound } from "lucide-react";
import { toast } from "sonner";
import { ApiClientError } from "@/lib/api";
import { formatDate } from "@/lib/utils";
import { profileFormSchema, type ProfileFormValues } from "@/schemas/profile";
import { updateMyProfile, type UpdateProfilePayload } from "@/services/users";
import { useAuthProfile } from "@/components/auth/RequireAuth";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { UserProfile } from "@/types";

interface ProfileFormProps {
  /** Sellers can edit businessName / businessDescription. */
  showBusinessFields?: boolean;
}

function toFormValues(profile: UserProfile): ProfileFormValues {
  return {
    name: profile.name,
    phone: profile.phone ?? "",
    address: profile.address ?? "",
    profileImage: profile.image ?? "",
    businessName: profile.businessName ?? "",
    businessDescription: profile.businessDescription ?? "",
  };
}

const PROFILE_FIELDS: ReadonlyArray<keyof ProfileFormValues> = [
  "name",
  "phone",
  "address",
  "profileImage",
  "businessName",
  "businessDescription",
];

export function ProfileForm({ showBusinessFields = false }: ProfileFormProps) {
  const { profile, refresh } = useAuthProfile();
  const [refreshing, setRefreshing] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: toFormValues(profile),
  });

  const initial = toFormValues(profile);

  async function onSubmit(values: ProfileFormValues) {
    const payload: UpdateProfilePayload = {};

    const name = values.name.trim();
    if (name !== initial.name.trim()) payload.name = name;
    if (values.phone.trim() !== initial.phone.trim() && values.phone.trim() !== "") {
      payload.phone = values.phone.trim();
    }
    if (values.address.trim() !== initial.address.trim() && values.address.trim() !== "") {
      payload.address = values.address.trim();
    }
    if (values.profileImage.trim() !== initial.profileImage.trim() && values.profileImage.trim() !== "") {
      payload.profileImage = values.profileImage.trim();
    }
    if (showBusinessFields) {
      if (
        values.businessName.trim() !== initial.businessName.trim() &&
        values.businessName.trim() !== ""
      ) {
        payload.businessName = values.businessName.trim();
      }
      if (
        values.businessDescription.trim() !== initial.businessDescription.trim() &&
        values.businessDescription.trim() !== ""
      ) {
        payload.businessDescription = values.businessDescription.trim();
      }
    }

    if (Object.keys(payload).length === 0) {
      toast.info("No changes to save.");
      return;
    }

    try {
      const updated = await updateMyProfile(payload);
      setRefreshing(true);
      await refresh();
      reset(toFormValues(updated));
      toast.success("Profile updated successfully.");
    } catch (error) {
      if (error instanceof ApiClientError) {
        if (error.details && error.details.length > 0) {
          let mapped = false;
          for (const detail of error.details) {
            if (
              (PROFILE_FIELDS as readonly string[]).includes(detail.field)
            ) {
              setError(detail.field as keyof ProfileFormValues, {
                type: "server",
                message: detail.message,
              });
              mapped = true;
            }
          }
          if (mapped) return;
        }
        toast.error(error.message);
        return;
      }
      toast.error("Could not update your profile. Please try again.");
    } finally {
      setRefreshing(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-8"
      >
        <div className="mb-6">
          <h2 className="text-lg font-bold text-foreground">Account details</h2>
          <p className="mt-1 text-sm text-muted">
            Keep your contact information up to date so buyers and sellers can reach you.
          </p>
        </div>

        <div className="space-y-4">
          <Field id="profile-name" label="Full name" required error={errors.name?.message}>
            <Input
              id="profile-name"
              autoComplete="name"
              invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? "profile-name-error" : undefined}
              {...register("name")}
            />
          </Field>

          <Field id="profile-email" label="Email address" required hint="Email is managed by your login and cannot be changed here.">
            <Input id="profile-email" type="email" value={profile.email} disabled readOnly />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="profile-phone" label="Phone" error={errors.phone?.message}>
              <Input
                id="profile-phone"
                type="tel"
                autoComplete="tel"
                placeholder="+8801XXXXXXXXX"
                invalid={Boolean(errors.phone)}
                aria-describedby={errors.phone ? "profile-phone-error" : undefined}
                {...register("phone")}
              />
            </Field>
            <Field id="profile-image" label="Profile image URL" error={errors.profileImage?.message}>
              <Input
                id="profile-image"
                type="url"
                placeholder="https://example.com/avatar.jpg"
                invalid={Boolean(errors.profileImage)}
                aria-describedby={errors.profileImage ? "profile-image-error" : undefined}
                {...register("profileImage")}
              />
            </Field>
          </div>

          <Field id="profile-address" label="Address" error={errors.address?.message}>
            <Input
              id="profile-address"
              autoComplete="street-address"
              placeholder="City, area, street"
              invalid={Boolean(errors.address)}
              aria-describedby={errors.address ? "profile-address-error" : undefined}
              {...register("address")}
            />
          </Field>

          {showBusinessFields ? (
            <div className="space-y-4 rounded-2xl border border-border bg-card-muted/50 p-4 sm:p-5">
              <div>
                <h3 className="text-sm font-semibold text-foreground">Seller business details</h3>
                <p className="mt-0.5 text-xs text-muted">
                  Shown to buyers on your seller profile and listings.
                </p>
              </div>
              <Field
                id="profile-business-name"
                label="Business name"
                error={errors.businessName?.message}
              >
                <Input
                  id="profile-business-name"
                  placeholder="Your shop or business name"
                  invalid={Boolean(errors.businessName)}
                  aria-describedby={
                    errors.businessName ? "profile-business-name-error" : undefined
                  }
                  {...register("businessName")}
                />
              </Field>
              <Field
                id="profile-business-description"
                label="Business description"
                error={errors.businessDescription?.message}
              >
                <Textarea
                  id="profile-business-description"
                  rows={4}
                  placeholder="What do you sell? What should buyers know about your shop?"
                  invalid={Boolean(errors.businessDescription)}
                  aria-describedby={
                    errors.businessDescription
                      ? "profile-business-description-error"
                      : undefined
                  }
                  {...register("businessDescription")}
                />
              </Field>
            </div>
          ) : null}
        </div>

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted">
            {isDirty ? "You have unsaved changes." : "All changes are saved."}
          </p>
          <Button type="submit" loading={isSubmitting || refreshing} disabled={!isDirty}>
            {!(isSubmitting || refreshing) ? (
              <Save className="h-4 w-4" aria-hidden="true" />
            ) : null}
            {isSubmitting || refreshing ? "Saving…" : "Save changes"}
          </Button>
        </div>
      </form>

      <aside className="space-y-4">
        <div className="rounded-3xl border border-border bg-card p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-cover bg-center bg-primary/10 text-lg font-bold text-primary ring-1 ring-border">
              {profile.image ? (
                <span
                  role="img"
                  aria-label={`${profile.name} avatar`}
                  className="h-full w-full rounded-2xl bg-cover bg-center"
                  style={{ backgroundImage: `url("${profile.image.replace(/"/g, "%22")}")` }}
                />
              ) : (
                <UserRound className="h-6 w-6" aria-hidden="true" />
              )}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-foreground">{profile.name}</p>
              <p className="truncate text-xs text-muted">{profile.email}</p>
            </div>
          </div>
          <dl className="mt-4 space-y-2.5 text-sm">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted">Account type</dt>
              <dd className="inline-flex items-center rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide text-primary">
                {profile.role}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted">Seller status</dt>
              <dd className="text-xs font-semibold capitalize text-foreground">
                {profile.sellerStatus ?? "—"}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted">Member since</dt>
              <dd className="text-xs font-medium text-foreground">{formatDate(profile.createdAt)}</dd>
            </div>
          </dl>
        </div>

        <div className="flex items-start gap-2.5 rounded-2xl border border-border bg-card-muted/60 p-4 text-xs leading-relaxed text-muted">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          <p>
            Your role, seller approval status, and account standing are managed by
            Bechedaw.com. Contact support if something looks wrong.
          </p>
        </div>
      </aside>
    </div>
  );
}
