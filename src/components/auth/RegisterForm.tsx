"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CircleAlert, ShoppingBag, Store, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import { clearAccessTokenCache } from "@/lib/api";
import { cn, sanitizeRedirect } from "@/lib/utils";
import { registerSchema, type RegisterValues } from "@/schemas/auth";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirect");
  const initialRole = searchParams.get("role") === "seller" ? "seller" : "user";
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
      role: initialRole,
      profileImage: "",
    },
  });

  const selectedRole = useWatch({ control, name: "role" });

  async function onSubmit(values: RegisterValues) {
    setFormError(null);
    try {
      const { error } = await authClient.signUp.email({
        name: values.name,
        email: values.email,
        password: values.password,
        image: values.profileImage.trim() || undefined,
        role: values.role,
      });

      if (error) {
        let message = error.message || "Could not create your account. Please try again.";
        if (error.status === 429) {
          message = "Too many registration attempts. Please wait a moment and try again.";
        } else if (
          error.status === 422 ||
          error.code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL"
        ) {
          message =
            error.code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL"
              ? "An account with this email already exists. Try signing in instead."
              : error.message || message;
        } else if (error.status === 400) {
          message = error.message || "Please check your details and try again.";
        }
        setFormError(message);
        return;
      }

      clearAccessTokenCache();
      const home = values.role === "seller" ? "/dashboard/seller/status" : "/dashboard/user";
      toast.success(
        values.role === "seller"
          ? "Seller account created. Your application is pending review."
          : "Account created. Welcome to Bechedaw.com!"
      );
      router.replace(sanitizeRedirect(redirectTo, home));
      router.refresh();
    } catch {
      setFormError(
        "Unable to create your account right now. Please check your connection and try again."
      );
    }
  }

  return (
    <section className="rounded-3xl border border-border bg-card p-6 shadow-xl shadow-stone-900/5 sm:p-8">
      <div className="mb-6 space-y-1.5">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Create your account
        </h1>
        <p className="text-sm text-muted">
          Join the community marketplace for pre-owned goods.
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

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        <fieldset>
          <legend className="mb-2 block text-sm font-medium text-foreground">
            How do you want to use Bechedaw.com?
            <span className="ml-0.5 text-danger" aria-hidden="true">
              *
            </span>
          </legend>
          <div className="grid grid-cols-2 gap-3">
            <RoleOption
              value="user"
              label="Buy"
              description="Shop pre-owned goods"
              icon={<ShoppingBag className="h-5 w-5" aria-hidden="true" />}
              checked={selectedRole === "user"}
              onSelect={() => setValue("role", "user", { shouldValidate: true })}
            />
            <RoleOption
              value="seller"
              label="Sell"
              description="List items after approval"
              icon={<Store className="h-5 w-5" aria-hidden="true" />}
              checked={selectedRole === "seller"}
              onSelect={() => setValue("role", "seller", { shouldValidate: true })}
            />
          </div>
          <input type="hidden" {...register("role")} />
          {errors.role?.message ? (
            <p role="alert" className="mt-1.5 text-sm text-danger">
              {errors.role.message}
            </p>
          ) : null}
        </fieldset>

        <Field id="register-name" label="Full name" required error={errors.name?.message}>
          <Input
            id="register-name"
            autoComplete="name"
            placeholder="Your full name"
            invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? "register-name-error" : undefined}
            {...register("name")}
          />
        </Field>

        <Field id="register-email" label="Email address" required error={errors.email?.message}>
          <Input
            id="register-email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "register-email-error" : undefined}
            {...register("email")}
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="register-password" label="Password" required error={errors.password?.message}>
            <Input
              id="register-password"
              type="password"
              autoComplete="new-password"
              placeholder="Min. 8 characters"
              invalid={Boolean(errors.password)}
              aria-describedby={
                errors.password ? "register-password-error" : "register-password-hint"
              }
              {...register("password")}
            />
          </Field>
          <Field
            id="register-confirm-password"
            label="Confirm password"
            required
            error={errors.confirmPassword?.message}
          >
            <Input
              id="register-confirm-password"
              type="password"
              autoComplete="new-password"
              placeholder="Repeat password"
              invalid={Boolean(errors.confirmPassword)}
              aria-describedby={
                errors.confirmPassword ? "register-confirm-password-error" : undefined
              }
              {...register("confirmPassword")}
            />
          </Field>
        </div>
        <p id="register-password-hint" className="-mt-2 text-xs text-muted">
          Use at least 8 characters with an uppercase letter, a lowercase letter, and a number.
        </p>

        <Field
          id="register-image"
          label="Profile image URL"
          error={errors.profileImage?.message}
          hint="Paste a link to a profile photo (https://…). You can add this later too."
        >
          <Input
            id="register-image"
            type="url"
            autoComplete="url"
            placeholder="https://example.com/avatar.jpg"
            invalid={Boolean(errors.profileImage)}
            aria-describedby={
              errors.profileImage ? "register-image-error" : "register-image-hint"
            }
            {...register("profileImage")}
          />
        </Field>

        {selectedRole === "seller" ? (
          <p className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-xs leading-relaxed text-amber-900">
            Seller accounts start in <strong>pending</strong> status. You can
            explore your seller dashboard, but you will not be able to publish
            listings until an admin approves your account.
          </p>
        ) : null}

        <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
          {!isSubmitting ? <UserPlus className="h-4 w-4" aria-hidden="true" /> : null}
          {isSubmitting
            ? "Creating account…"
            : selectedRole === "seller"
              ? "Create seller account"
              : "Create buyer account"}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted">
        Already have an account?{" "}
        <Link
          href={
            redirectTo
              ? `/login?redirect=${encodeURIComponent(redirectTo)}`
              : "/login"
          }
          className="font-semibold text-primary underline-offset-4 hover:underline"
        >
          Sign in
        </Link>
      </p>
      <p className="mt-3 text-center text-xs leading-relaxed text-muted">
        By creating an account you agree to our{" "}
        <Link href="/terms" className="font-medium text-stone-600 underline-offset-2 hover:underline">
          Terms &amp; Conditions
        </Link>
        .
      </p>
    </section>
  );
}

function RoleOption({
  value,
  label,
  description,
  icon,
  checked,
  onSelect,
}: {
  value: "user" | "seller";
  label: string;
  description: string;
  icon: ReactNode;
  checked: boolean;
  onSelect: () => void;
}) {
  return (
    <label
      className={cn(
        "flex cursor-pointer flex-col gap-1.5 rounded-2xl border p-3.5 transition-colors focus-within:ring-4 focus-within:ring-primary/20",
        checked
          ? "border-primary bg-primary/5 shadow-sm"
          : "border-border bg-card hover:bg-card-muted"
      )}
    >
      <input
        type="radio"
        name="account-intent"
        value={value}
        checked={checked}
        onChange={onSelect}
        className="sr-only"
      />
      <span
        className={cn(
          "flex h-9 w-9 items-center justify-center rounded-xl",
          checked ? "bg-primary text-primary-foreground" : "bg-card-muted text-stone-600"
        )}
      >
        {icon}
      </span>
      <span className="text-sm font-semibold text-foreground">{label}</span>
      <span className="text-xs leading-snug text-muted">{description}</span>
    </label>
  );
}
