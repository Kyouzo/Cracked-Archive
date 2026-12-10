import { useEffect, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { MoreHorizontal, Pencil, Plus, Tags, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { categoryIcon } from "@/components/downloads/category-icon";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { PageHeader } from "@/components/admin/page-header";
import { EmptyState, ErrorState, Spinner } from "@/components/states";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { ApiError } from "@/lib/api";
import { errorMessage } from "@/lib/errors";
import { formatCount } from "@/lib/format";
import {
  createCategory,
  deleteCategory,
  invalidateDownloadQueries,
  updateCategory,
  useCategoryStats,
} from "@/lib/queries";
import { usePageTitle } from "@/lib/use-page-title";
import {
  categoryInputSchema,
  slugify,
  type CategoryInput,
} from "@/shared/schemas";
import type { CategoryStat } from "@/types/models";

const EMPTY: CategoryInput = { name: "", slug: "", description: "" };

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="mt-1.5 text-[12px] leading-relaxed text-danger">
      {message}
    </p>
  );
}

function CategoryDialog({
  open,
  category,
  onOpenChange,
  onSaved,
}: {
  open: boolean;
  category: CategoryStat | null;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}) {
  const isEdit = category !== null;
  const slugTouched = useRef(false);

  const form = useForm<CategoryInput>({
    resolver: zodResolver(categoryInputSchema),
    defaultValues: EMPTY,
  });

  useEffect(() => {
    if (!open) return;
    slugTouched.current = isEdit;
    form.reset(
      category
        ? {
            name: category.name,
            slug: category.slug,
            description: category.description ?? "",
          }
        : EMPTY,
    );
  }, [open, category, isEdit, form]);

  const name = form.watch("name");

  useEffect(() => {
    if (!open || slugTouched.current) return;
    form.setValue("slug", slugify(name), { shouldValidate: false });
  }, [name, open, form]);

  const mutation = useMutation({
    mutationFn: (values: CategoryInput) =>
      category ? updateCategory(category.id, values) : createCategory(values),
    onSuccess: () => {
      toast.success(isEdit ? "Category updated." : "Category created.");
      onSaved();
      onOpenChange(false);
    },
    onError: (error) => {
      if (error instanceof ApiError && error.status === 409) {
        form.setError("slug", { type: "server", message: error.message });
        return;
      }
      if (error instanceof ApiError && error.details) {
        for (const [field, messages] of Object.entries(error.details)) {
          if (field === "name" || field === "slug" || field === "description") {
            form.setError(field, { type: "server", message: messages.join(" ") });
          }
        }
        return;
      }
      toast.error(errorMessage(error));
    },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit category" : "New category"}</DialogTitle>
          <DialogDescription>
            Categories group releases on the catalogue. The slug appears in browse URLs.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
          className="space-y-4"
          noValidate
        >
          <div className="space-y-1.5">
            <Label htmlFor="category-name">Name</Label>
            <Input
              id="category-name"
              placeholder="Visuals"
              autoComplete="off"
              aria-invalid={Boolean(form.formState.errors.name)}
              {...form.register("name")}
            />
            <FieldError message={form.formState.errors.name?.message} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="category-slug">Slug</Label>
            <Input
              id="category-slug"
              placeholder="visuals"
              autoComplete="off"
              className="font-mono text-[13px]"
              aria-invalid={Boolean(form.formState.errors.slug)}
              {...form.register("slug", {
                onChange: () => {
                  slugTouched.current = true;
                },
              })}
            />
            <FieldError message={form.formState.errors.slug?.message} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="category-description">Description</Label>
            <Textarea
              id="category-description"
              rows={3}
              placeholder="What belongs in this category?"
              aria-invalid={Boolean(form.formState.errors.description)}
              {...form.register("description")}
            />
            <FieldError message={form.formState.errors.description?.message} />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={mutation.isPending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? <Spinner /> : null}
              {isEdit ? "Save changes" : "Create category"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function AdminCategoriesPage() {
  usePageTitle("Categories");

  const queryClient = useQueryClient();
  const categories = useCategoryStats();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<CategoryStat | null>(null);
  const [pendingDelete, setPendingDelete] = useState<CategoryStat | null>(null);

  const deleteMutation = useMutation({
    mutationFn: (category: CategoryStat) => deleteCategory(category.id),
    onSuccess: () => {
      invalidateDownloadQueries(queryClient);
      toast.success("Category deleted.");
      setPendingDelete(null);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  function openCreate() {
    setEditing(null);
    setDialogOpen(true);
  }

  function openEdit(category: CategoryStat) {
    setEditing(category);
    setDialogOpen(true);
  }

  const total = categories.data?.length ?? 0;

  return (
    <div className="space-y-6">
      <PageHeader
        label="Catalogue"
        title="Categories"
        description="The shelves of the vault. Every release belongs to one category."
        actions={
          <Button onClick={openCreate}>
            <Plus />
            New category
          </Button>
        }
      />

      {categories.isError ? (
        <ErrorState
          title="Categories could not be loaded"
          description="The catalogue did not answer. Retry in a moment."
          onRetry={() => void categories.refetch()}
        />
      ) : categories.isPending ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }, (_, index) => (
            <Skeleton key={index} className="h-44 rounded-xl" />
          ))}
        </div>
      ) : total === 0 ? (
        <EmptyState
          icon={Tags}
          title="No categories yet"
          description="Create the first category before uploading a release."
          action={
            <Button size="sm" onClick={openCreate}>
              <Plus />
              New category
            </Button>
          }
        />
      ) : (
        <>
          <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-faint">
            {total} {total === 1 ? "category" : "categories"}
          </p>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {categories.data.map((category) => {
              const Icon = categoryIcon(category.slug);
              const busy =
                deleteMutation.isPending &&
                deleteMutation.variables?.id === category.id;

              return (
                <article
                  key={category.id}
                  className="flex flex-col rounded-xl border border-line bg-surface p-5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="flex size-10 items-center justify-center rounded-lg border border-line bg-white/[0.03] text-muted">
                      <Icon className="size-[18px]" aria-hidden="true" />
                    </span>

                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-8"
                          aria-label={`Actions for ${category.name}`}
                          disabled={busy}
                        >
                          <MoreHorizontal />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onSelect={() => openEdit(category)}>
                          <Pencil />
                          Edit category
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          destructive
                          onSelect={() => setPendingDelete(category)}
                        >
                          <Trash2 />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>

                  <h2 className="mt-4 text-[15px] font-semibold tracking-tight text-ink">
                    {category.name}
                  </h2>
                  <p className="mt-0.5 font-mono text-[11px] text-faint">
                    {category.slug} · {formatCount(category.download_count)}{" "}
                    {category.download_count === 1 ? "release" : "releases"}
                  </p>
                  <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-muted">
                    {category.description || "No description yet."}
                  </p>

                  <div className="mt-auto flex items-center gap-2 pt-4">
                    <Button variant="secondary" size="sm" onClick={() => openEdit(category)}>
                      <Pencil />
                      Edit
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setPendingDelete(category)}
                    >
                      <Trash2 />
                      Delete
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      <CategoryDialog
        open={dialogOpen}
        category={editing}
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) setEditing(null);
        }}
        onSaved={() => invalidateDownloadQueries(queryClient)}
      />

      <ConfirmDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
        title="Delete this category?"
        description={
          <>
            <span className="font-medium text-ink">{pendingDelete?.name}</span> is removed from
            the catalogue. Categories that still hold releases cannot be deleted.
          </>
        }
        busy={deleteMutation.isPending}
        onConfirm={() => {
          if (pendingDelete) deleteMutation.mutate(pendingDelete);
        }}
      />
    </div>
  );
}
