"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CircleAlert, LogIn } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { clearAccessTokenCache } from "@/lib/api";
import { sanitizeRedirect } from "@/lib/utils";
import { loginSchema, type LoginValues } from "@/schemas/auth";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

function dashboardHomeForRole(role: string | null | undefined): string {
  if (role === "admin") return "/dashboard/admin";
  if (role === "seller") return "/dashboard/seller";
  return "/dashboard/user";
}

export function LoginForm() {
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirect");
  const errorParam = searchParams.get("error");
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const [formError, setFormError] = useState<string | null>(
    errorParam === "banned"
      ? "This account has been banned. Please contact support if you believe this is a mistake."
      : null
  );

  useEffect(() => {
    if (sessionPending || !session?.user) return;
    window.location.replace(
      sanitizeRedirect(redirectTo, dashboardHomeForRole(session.user.role))
    );
  }, [session, sessionPending, redirectTo]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  async function onSubmit(values: LoginValues) {
    setFormError(null);
    try {
      const { data, error } = await authClient.signIn.email({
        email: values.email,
        password: values.password,
      });

      if (error) {
        const message =
          error.status === 429
            ? "Too many sign-in attempts. Please wait a moment and try again."
            : error.status === 403
              ? error.message || "Your account is not allowed to sign in."
              : error.message || "Invalid email or password.";
        setFormError(message);
        return;
      }

      clearAccessTokenCache();
      const target = sanitizeRedirect(
        redirectTo,
        dashboardHomeForRole(data?.user?.role)
      );
      // Hard navigation guarantees the new session cookie is picked up by the
      // destination route guard instead of racing the client session atom.
      window.location.replace(target);
    } catch {
      setFormError("Unable to sign in right now. Please check your connection and try again.");
    }
  }

  return (
    <section className="rounded-3xl border border-border bg-card p-6 shadow-xl shadow-stone-900/5 sm:p-8">
      <div className="mb-6 space-y-1.5">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Welcome back</h1>
        <p className="text-sm text-muted">
          Sign in to manage your listings, orders, and profile.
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

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <Field id="login-email" label="Email address" required error={errors.email?.message}>
          <Input
            id="login-email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "login-email-error" : undefined}
            {...register("email")}
          />
        </Field>

        <Field id="login-password" label="Password" required error={errors.password?.message}>
          <Input
            id="login-password"
            type="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? "login-password-error" : undefined}
            {...register("password")}
          />
        </Field>

        <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
          {!isSubmitting ? <LogIn className="h-4 w-4" aria-hidden="true" /> : null}
          {isSubmitting ? "Signing in…" : "Sign in"}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted">
        New to Bechedaw.com?{" "}
        <Link
          href={
            redirectTo
              ? `/register?redirect=${encodeURIComponent(redirectTo)}`
              : "/register"
          }
          className="font-semibold text-primary underline-offset-4 hover:underline"
        >
          Create an account
        </Link>
      </p>
    </section>
  );
}
