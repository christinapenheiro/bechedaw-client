"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Pencil,
  Plus,
  Power,
  RefreshCw,
  ShieldCheck,
  Tag,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { CategoryForm } from "@/components/admin/CategoryForm";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { Button } from "@/components/ui/button";
import { LoadingPanel } from "@/components/ui/loading-panel";
import { ApiClientError } from "@/lib/api";
import {
  createCategory,
  deleteCategory,
  fetchCategories,
  updateCategory,
} from "@/services/categories";
import type { Category, Role } from "@/types";
import type { CategoryFormValues } from "@/schemas/category";

const ADMIN_ROLES: Role[] = ["admin"];

export default function AdminCategoriesPage() {
  return (
    <RequireAuth roles={ADMIN_ROLES}>
      <AdminCategories />
    </RequireAuth>
  );
}

function AdminCategories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiClientError | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const requestIdRef = useRef(0);

  useEffect(() => {
    const requestId = ++requestIdRef.current;
    let cancelled = false;

    async function load(): Promise<void> {
      try {
        const result = await fetchCategories(true);
        if (cancelled || requestId !== requestIdRef.current) return;
        setCategories(result);
        setError(null);
      } catch (err) {
        if (cancelled || requestId !== requestIdRef.current) return;
        setError(
          err instanceof ApiClientError
            ? err
            : new ApiClientError(500, "UNKNOWN", "Unable to load categories.")
        );
      } finally {
        if (!cancelled && requestId === requestIdRef.current) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [reloadToken]);

  function reload() {
    setLoading(true);
    setReloadToken((token) => token + 1);
  }

  async function handleCreate(values: CategoryFormValues) {
    const created = await createCategory(values);
    toast.success(`Category "${created.name}" created.`);
    reload();
  }

  async function handleUpdate(id: string, values: CategoryFormValues) {
    const updated = await updateCategory(id, values);
    toast.success(`Category "${updated.name}" updated.`);
    setEditingId(null);
    reload();
  }

  async function handleToggleActive(category: Category) {
    setTogglingId(category.id);
    try {
      const updated = await updateCategory(category.id, {
        isActive: !category.isActive,
      });
      toast.success(
        updated.isActive
          ? `Category "${updated.name}" activated.`
          : `Category "${updated.name}" deactivated.`
      );
      reload();
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : "Could not update the category status."
      );
    } finally {
      setTogglingId(null);
    }
  }

  async function handleDelete(category: Category) {
    setDeletingId(category.id);
    try {
      await deleteCategory(category.id);
      toast.success(`Category "${category.name}" deleted.`);
      setConfirmDeleteId(null);
      reload();
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : "Could not delete the category. Please try again."
      );
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <>
      <DashboardHeader
        badge={
          <span className="inline-flex items-center gap-1.5 rounded-full bg-stone-900 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-white">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Administrator
          </span>
        }
        title="Categories"
        description="Create and manage marketplace categories. Categories with listings attached cannot be deleted; deactivate them instead."
        actions={
          <Link
            href="/dashboard/admin"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-semibold text-foreground transition-colors hover:bg-card-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Admin dashboard
          </Link>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[380px_minmax(0,1fr)]">
        <section className="h-fit rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6">
          <div className="mb-5 flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <Plus className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-bold text-foreground">New category</h2>
              <p className="text-xs text-muted">
                A URL-friendly slug is generated automatically.
              </p>
            </div>
          </div>
          <CategoryForm
            submitLabel="Create category"
            submittingLabel="Creating…"
            resetOnSuccess
            onSubmit={handleCreate}
          />
        </section>

        <section>
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-foreground">
              All categories
              <span className="ml-2 text-sm font-medium text-muted">
                ({categories.length})
              </span>
            </h2>
            <Button
              variant="ghost"
              size="sm"
              loading={loading && categories.length > 0}
              onClick={reload}
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Refresh
            </Button>
          </div>

          {loading && categories.length === 0 ? (
            <LoadingPanel label="Loading categories…" withSkeleton />
          ) : error ? (
            <div className="rounded-3xl border border-red-200 bg-red-50 p-6 sm:p-8">
              <h3 className="text-lg font-bold text-red-950">
                We couldn&apos;t load categories
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-red-900">
                {error.message}
              </p>
              <Button variant="outline" className="mt-5" onClick={reload}>
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Try again
              </Button>
            </div>
          ) : categories.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-border bg-card/70 p-8 text-center">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-card-muted text-stone-600">
                <Tag className="h-6 w-6" aria-hidden="true" />
              </span>
              <h3 className="mt-4 text-base font-bold text-foreground">
                No categories yet
              </h3>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
                Create your first category using the form on the left. Active
                categories appear publicly on the Categories page.
              </p>
            </div>
          ) : (
            <ul className="space-y-4">
              {categories.map((category) => {
                const isEditing = editingId === category.id;
                const isConfirmingDelete = confirmDeleteId === category.id;
                const isToggling = togglingId === category.id;
                const isDeleting = deletingId === category.id;

                return (
                  <li
                    key={category.id}
                    className="rounded-3xl border border-border bg-card p-5 shadow-sm"
                  >
                    {isEditing ? (
                      <div>
                        <div className="mb-4 flex items-center justify-between gap-3">
                          <h3 className="text-base font-bold text-foreground">
                            Edit category
                          </h3>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setEditingId(null)}
                          >
                            Close
                          </Button>
                        </div>
                        <CategoryForm
                          initialValues={{
                            name: category.name,
                            description: category.description,
                            image: category.image,
                            isActive: category.isActive,
                          }}
                          submitLabel="Save changes"
                          onCancel={() => setEditingId(null)}
                          onSubmit={(values) => handleUpdate(category.id, values)}
                        />
                      </div>
                    ) : (
                      <>
                        <div className="flex flex-wrap items-start gap-4">
                          <span
                            role="img"
                            aria-label={`${category.name} cover image`}
                            className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-primary/10 bg-cover bg-center text-primary ring-1 ring-border"
                            style={
                              category.image
                                ? {
                                    backgroundImage: `url("${category.image.replace(/"/g, "%22")}")`,
                                  }
                                : undefined
                            }
                          >
                            {!category.image ? (
                              <Tag className="h-6 w-6" aria-hidden="true" />
                            ) : null}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="text-base font-bold text-foreground">
                                {category.name}
                              </h3>
                              <span
                                className={
                                  category.isActive
                                    ? "inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200"
                                    : "inline-flex items-center rounded-full bg-card-muted px-2.5 py-0.5 text-xs font-semibold text-muted ring-1 ring-border"
                                }
                              >
                                {category.isActive ? "Active" : "Inactive"}
                              </span>
                            </div>
                            <p className="mt-0.5 font-mono text-xs text-muted">
                              /{category.slug}
                            </p>
                            <p className="mt-2 text-sm leading-relaxed text-muted">
                              {category.description}
                            </p>
                          </div>
                        </div>

                        {isConfirmingDelete ? (
                          <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 p-4">
                            <p className="text-sm font-medium text-red-950">
                              Delete &ldquo;{category.name}&rdquo;? This cannot be
                              undone. Categories with listings cannot be deleted.
                            </p>
                            <div className="mt-3 flex flex-wrap gap-2">
                              <Button
                                size="sm"
                                variant="danger"
                                loading={isDeleting}
                                onClick={() => void handleDelete(category)}
                              >
                                <Trash2 className="h-4 w-4" aria-hidden="true" />
                                {isDeleting ? "Deleting…" : "Confirm delete"}
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={isDeleting}
                                onClick={() => setConfirmDeleteId(null)}
                              >
                                Cancel
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-4">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setEditingId(category.id);
                                setConfirmDeleteId(null);
                              }}
                            >
                              <Pencil className="h-4 w-4" aria-hidden="true" />
                              Edit
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              loading={isToggling}
                              onClick={() => void handleToggleActive(category)}
                            >
                              <Power className="h-4 w-4" aria-hidden="true" />
                              {isToggling
                                ? "Updating…"
                                : category.isActive
                                  ? "Deactivate"
                                  : "Activate"}
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-danger"
                              onClick={() => {
                                setConfirmDeleteId(category.id);
                                setEditingId(null);
                              }}
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                              Delete
                            </Button>
                          </div>
                        )}
                      </>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
