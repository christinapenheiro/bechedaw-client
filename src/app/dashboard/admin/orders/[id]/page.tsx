"use client";

import { Suspense } from "react";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { OrderDetailRoute } from "@/components/orders/OrderDetailView";
import { LoadingPanel } from "@/components/ui/loading-panel";
import type { Role } from "@/types";

const ADMIN_ROLES: Role[] = ["admin"];

export default function AdminOrderDetailPage() {
  return (
    <Suspense
      fallback={<LoadingPanel label="Loading order..." withSkeleton />}
    >
      <RequireAuth roles={ADMIN_ROLES}>
        <OrderDetailRoute
          backHref="/dashboard/admin/orders"
          backLabel="Back to admin orders"
        />
      </RequireAuth>
    </Suspense>
  );
}
