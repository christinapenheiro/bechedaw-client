"use client";

import { RequireAuth } from "@/components/auth/RequireAuth";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { ProfileForm } from "@/components/profile/ProfileForm";
import type { Role } from "@/types";

const ADMIN_ROLES: Role[] = ["admin"];

export default function AdminProfilePage() {
  return (
    <RequireAuth roles={ADMIN_ROLES}>
      <DashboardHeader
        badge={
          <span className="inline-flex items-center rounded-full bg-stone-900 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-white">
            Administrator
          </span>
        }
        title="Admin profile"
        description="Update your personal contact details."
      />
      <ProfileForm />
    </RequireAuth>
  );
}
