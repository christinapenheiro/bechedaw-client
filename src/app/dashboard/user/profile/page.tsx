"use client";

import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { ProfileForm } from "@/components/profile/ProfileForm";
import type { Role } from "@/types";

const PROFILE_ROLES: Role[] = ["user", "seller", "admin"];

export default function UserProfilePage() {
  return (
    <RequireAuth roles={PROFILE_ROLES}>
      <DashboardHeader
        badge={
          <span className="inline-flex items-center rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-primary">
            Profile settings
          </span>
        }
        title="Your profile"
        description="Update your personal contact details and profile photo."
      />
      <ProfileForm />
    </RequireAuth>
  );
}
