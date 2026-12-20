"use client";

import { Suspense } from "react";
import { LoginForm } from "@/components/auth/LoginForm";
import { LoadingPanel } from "@/components/ui/loading-panel";

export default function LoginPage() {
  return (
    <Suspense fallback={<LoadingPanel label="Loading sign in…" />}>
      <LoginForm />
    </Suspense>
  );
}
