"use client";

import { Suspense } from "react";
import { RegisterForm } from "@/components/auth/RegisterForm";
import { LoadingPanel } from "@/components/ui/loading-panel";

export default function RegisterPage() {
  return (
    <Suspense fallback={<LoadingPanel label="Loading registration…" />}>
      <RegisterForm />
    </Suspense>
  );
}
