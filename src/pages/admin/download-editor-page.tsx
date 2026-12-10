import { useEffect, useState, type ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeft,
  ExternalLink,
  FileArchive,
  ImageIcon,
  Save,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { PageHeader } from "@/components/admin/page-header";
import { UploadField } from "@/components/admin/upload-field";
import { ErrorState, PageLoader, Spinner } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ApiError } from "@/lib/api";
import { downloadToInput } from "@/lib/download-input";
import { errorMessage } from "@/lib/errors";
import { formatBytes, mediaUrl } from "@/lib/format";
import {
  createDownload,
  deleteDownload,
  invalidateDownloadQueries,
  updateDownload,
  useAdminDownload,
  useCategoryStats,
} from "@/lib/queries";
import { uploadAsset } from "@/lib/upload";
import { usePageTitle } from "@/lib/use-page-title";
import {
  DOWNLOAD_STATUSES,
  downloadInputSchema,
  FILE_EXTENSIONS,
  IMAGE_EXTENSIONS,
  MAX_SCREENSHOTS,
  PLATFORM_LABELS,
  PLATFORMS,
  STATUS_LABELS,
  slugify,
  type DownloadInput,
} from "@/shared/schemas";

const FILE_ACCEPT = FILE_EXTENSIONS.map((extension) => `.${extension}`).join(",");
const IMAGE_ACCEPT = IMAGE_EXTENSIONS.map((extension) => `.${extension}`).join(",");

const EMPTY: DownloadInput = {
  title: "",
  slug: "",
  description: "",
  category_id: "",
  game_name: "",
  platform: "windows",
  version: "1.0.0",
  file_name: "",
  file_key: "",
  file_size: 0,
  thumbnail_key: null,
  screenshots: [],
  changelog: "",
  installation_instructions: "",
  requirements: "",
  source_url: "",
  status: "draft",
};

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="mt-1.5 text-[12px] leading-relaxed text-danger">
      {message}
    </p>
  );
}

function Card({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-xl border border-line bg-surface">
      <div className="border-b border-line px-5 py-4">
        <h2 className="text-[15px] font-semibold tracking-tight text-ink">{title}</h2>
        {description && (
          <p className="mt-1 text-[12px] leading-relaxed text-faint">{description}</p>
        )}
      </div>
      <div className="space-y-5 p-5">{children}</div>
    </section>
  );
}

export function DownloadEditorPage() {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  usePageTitle(isEdit ? "Edit release" : "New release");

  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const categories = useCategoryStats();
  const existing = useAdminDownload(id, isEdit);

  const [fileProgress, setFileProgress] = useState<number | null>(null);
  const [thumbProgress, setThumbProgress] = useState<number | null>(null);
  const [shotProgress, setShotProgress] = useState<number | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const form = useForm<DownloadInput>({
    resolver: zodResolver(downloadInputSchema),
    defaultValues: { ...EMPTY },
    mode: "onBlur",
  });
  const {
    register,
    handleSubmit,
    formState,
    reset,
    setValue,
    getValues,
    setError,
    watch,
  } = form;
  const errors = formState.errors;

  useEffect(() => {
    if (existing.data) reset(downloadToInput(existing.data.download));
  }, [existing.data, reset]);

  const saveMutation = useMutation({
    mutationFn: (values: DownloadInput) =>
      isEdit && id ? updateDownload(id, values) : createDownload(values),
    onSuccess: (saved) => {
      invalidateDownloadQueries(queryClient);
      toast.success(isEdit ? "Release saved." : "Release created.");
      if (!isEdit) {
        navigate(`/admin/downloads/${saved.id}`, { replace: true });
      } else {
        reset(downloadToInput(saved));
      }
    },
    onError: (error) => {
      if (error instanceof ApiError && error.details) {
        let applied = false;
        for (const [field, messages] of Object.entries(error.details)) {
          const message = messages[0];
          if (message && field in EMPTY) {
            setError(field as keyof DownloadInput, { type: "server", message });
            applied = true;
          }
        }
        if (applied) {
          toast.error("Some fields need attention.");
          return;
        }
      }
      toast.error(errorMessage(error));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (releaseId: string) => deleteDownload(releaseId),
    onSuccess: () => {
      invalidateDownloadQueries(queryClient);
      toast.success("Release deleted.");
      navigate("/admin/downloads", { replace: true });
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  async function handleFileUpload(files: File[]) {
    const file = files[0];
    if (!file) return;
    setFileProgress(0);
    try {
      const { key, size } = await uploadAsset(file, "file", setFileProgress);
      setValue("file_key", key, { shouldValidate: true, shouldDirty: true });
      setValue("file_name", file.name, { shouldValidate: true, shouldDirty: true });
      setValue("file_size", size, { shouldValidate: true, shouldDirty: true });
      toast.success("Release file uploaded.");
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setFileProgress(null);
    }
  }

  async function handleThumbnailUpload(files: File[]) {
    const file = files[0];
    if (!file) return;
    setThumbProgress(0);
    try {
      const { key } = await uploadAsset(file, "image", setThumbProgress);
      setValue("thumbnail_key", key, { shouldDirty: true });
      toast.success("Cover uploaded.");
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setThumbProgress(null);
    }
  }

  async function handleScreenshotsUpload(files: File[]) {
    for (const file of files) {
      if (getValues("screenshots").length >= MAX_SCREENSHOTS) {
        toast.error(`Up to ${MAX_SCREENSHOTS} screenshots per release.`);
        break;
      }
      setShotProgress(0);
      try {
        const { key } = await uploadAsset(file, "image", setShotProgress);
        setValue("screenshots", [...getValues("screenshots"), key], {
          shouldDirty: true,
        });
      } catch (error) {
        toast.error(errorMessage(error));
        break;
      }
    }
    setShotProgress(null);
  }

  function removeScreenshot(key: string) {
    setValue(
      "screenshots",
      getValues("screenshots").filter((item) => item !== key),
      { shouldDirty: true },
    );
  }

  const onSubmit = handleSubmit((values) => saveMutation.mutate(values));

  const fileKey = watch("file_key");
  const fileName = watch("file_name");
  const fileSize = watch("file_size");
  const thumbnailKey = watch("thumbnail_key");
  const screenshots = watch("screenshots");
  const cover = mediaUrl(thumbnailKey);
  const categoryList = categories.data ?? [];

  if (isEdit && existing.isPending) {
    return <PageLoader label="Loading release" />;
  }

  if (isEdit && existing.isError) {
    return (
      <ErrorState
        title="Release could not be loaded"
        description="It may have been deleted, or the admin API did not answer."
        onRetry={() => void existing.refetch()}
      />
    );
  }

  return (
    <form id="release-form" onSubmit={onSubmit} className="space-y-6" noValidate>
      <PageHeader
        label={isEdit ? "Edit release" : "New release"}
        title={isEdit ? getValues("title") || "Untitled release" : "Create a release"}
        description={
          isEdit
            ? "Update metadata, replace files and control publishing state."
            : "Upload the file, describe the release and publish when it is ready."
        }
        actions={
          <>
            <Button asChild variant="ghost">
              <Link to="/admin/downloads">
                <ArrowLeft />
                Back
              </Link>
            </Button>
            <Button type="submit" disabled={saveMutation.isPending}>
              {saveMutation.isPending ? <Spinner /> : <Save />}
              Save release
            </Button>
          </>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-6">
          <Card title="Basics" description="What the release is and where it belongs.">
            <div>
              <Label htmlFor="title">Title</Label>
              <Input
                id="title"
                placeholder="Ultimate Trainer"
                className="mt-2"
                aria-invalid={Boolean(errors.title)}
                {...register("title")}
                onBlur={(event) => {
                  void register("title").onBlur(event);
                  if (!getValues("slug") && event.target.value.trim()) {
                    setValue("slug", slugify(event.target.value), { shouldValidate: true });
                  }
                }}
              />
              <FieldError message={errors.title?.message} />
            </div>

            <div>
              <Label htmlFor="slug">Slug</Label>
              <Input
                id="slug"
                placeholder="ultimate-trainer"
                className="mt-2 font-mono text-[13px]"
                aria-invalid={Boolean(errors.slug)}
                {...register("slug")}
              />
              <p className="mt-1.5 text-[11px] leading-relaxed text-faint">
                Public URL: /downloads/&lt;slug&gt;. Leave empty to generate from the title.
              </p>
              <FieldError message={errors.slug?.message} />
            </div>

            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                rows={5}
                placeholder="What it does, what changed, what to expect."
                className="mt-2"
                aria-invalid={Boolean(errors.description)}
                {...register("description")}
              />
              <FieldError message={errors.description?.message} />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="game_name">Game</Label>
                <Input
                  id="game_name"
                  placeholder="Game title"
                  className="mt-2"
                  aria-invalid={Boolean(errors.game_name)}
                  {...register("game_name")}
                />
                <FieldError message={errors.game_name?.message} />
              </div>

              <div>
                <Label htmlFor="version">Version</Label>
                <Input
                  id="version"
                  placeholder="1.0.0"
                  className="mt-2 font-mono text-[13px]"
                  aria-invalid={Boolean(errors.version)}
                  {...register("version")}
                />
                <FieldError message={errors.version?.message} />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="category_id">Category</Label>
                <Select
                  id="category_id"
                  className="mt-2"
                  aria-invalid={Boolean(errors.category_id)}
                  {...register("category_id")}
                >
                  <option value="">Select a category</option>
                  {categoryList.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </Select>
                <FieldError message={errors.category_id?.message} />
                {!categories.isPending && categoryList.length === 0 && (
                  <p className="mt-1.5 text-[11px] text-amber-300">
                    No categories yet.{" "}
                    <Link to="/admin/categories" className="underline underline-offset-2">
                      Create one first.
                    </Link>
                  </p>
                )}
              </div>

              <div>
                <Label htmlFor="platform">Platform</Label>
                <Select
                  id="platform"
                  className="mt-2"
                  aria-invalid={Boolean(errors.platform)}
                  {...register("platform")}
                >
                  {PLATFORMS.map((platform) => (
                    <option key={platform} value={platform}>
                      {PLATFORM_LABELS[platform]}
                    </option>
                  ))}
                </Select>
                <FieldError message={errors.platform?.message} />
              </div>
            </div>
          </Card>

          <Card title="Release file" description="Uploaded straight to private storage. Up to 2 GB.">
            {fileKey ? (
              <div className="flex items-center gap-3 rounded-lg border border-line bg-[#0c0c0f] p-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-md border border-line text-muted">
                  <FileArchive className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-mono text-[12px] text-ink">{fileName}</p>
                  <p className="mt-0.5 font-mono text-[11px] text-faint">
                    {formatBytes(fileSize)}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Remove file"
                  onClick={() => {
                    setValue("file_key", "", { shouldDirty: true });
                    setValue("file_name", "", { shouldDirty: true });
                    setValue("file_size", 0, { shouldDirty: true });
                  }}
                >
                  <X />
                </Button>
              </div>
            ) : (
              <p className="text-[12px] text-faint">No file attached yet.</p>
            )}

            <UploadField
              id="release-file"
              label="Replace file"
              description={`${FILE_EXTENSIONS.join(", ").toUpperCase()} — up to 2 GB.`}
              accept={FILE_ACCEPT}
              progress={fileProgress}
              disabled={fileProgress !== null}
              onFiles={(files) => void handleFileUpload(files)}
            />
            <FieldError message={errors.file_key?.message ?? errors.file_size?.message} />
          </Card>

          <Card title="Media" description="Cover and screenshots are served through the media proxy.">
            <UploadField
              id="thumbnail"
              label="Cover image"
              description="PNG, JPG, WEBP, GIF or AVIF — up to 10 MB. 16:9 recommended."
              accept={IMAGE_ACCEPT}
              progress={thumbProgress}
              disabled={thumbProgress !== null}
              onFiles={(files) => void handleThumbnailUpload(files)}
            />

            {cover && (
              <div className="relative overflow-hidden rounded-lg border border-line">
                <img src={cover} alt="Cover preview" className="aspect-[16/9] w-full object-cover" />
                <Button
                  type="button"
                  variant="secondary"
                  size="icon"
                  aria-label="Remove cover"
                  className="absolute right-2 top-2 size-8"
                  onClick={() => setValue("thumbnail_key", null, { shouldDirty: true })}
                >
                  <X />
                </Button>
              </div>
            )}

            <UploadField
              id="screenshots"
              label="Screenshots"
              description={`Up to ${MAX_SCREENSHOTS} images, 10 MB each.`}
              accept={IMAGE_ACCEPT}
              multiple
              progress={shotProgress}
              disabled={shotProgress !== null || screenshots.length >= MAX_SCREENSHOTS}
              onFiles={(files) => void handleScreenshotsUpload(files)}
            />

            {screenshots.length > 0 ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {screenshots.map((key) => {
                  const url = mediaUrl(key);
                  return (
                    <div
                      key={key}
                      className="group relative overflow-hidden rounded-lg border border-line"
                    >
                      {url ? (
                        <img
                          src={url}
                          alt="Screenshot preview"
                          className="aspect-video w-full object-cover"
                        />
                      ) : (
                        <div className="flex aspect-video items-center justify-center bg-raised">
                          <ImageIcon className="size-4 text-white/20" />
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => removeScreenshot(key)}
                        aria-label="Remove screenshot"
                        className="absolute right-1.5 top-1.5 rounded-md border border-white/10 bg-black/70 p-1 text-white/80 backdrop-blur transition-colors hover:text-white"
                      >
                        <X className="size-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-[12px] text-faint">No screenshots attached.</p>
            )}
          </Card>

          <Card title="Details" description="Shown on the public release page. Plain text, line breaks preserved.">
            <div>
              <Label htmlFor="installation_instructions">Installation instructions</Label>
              <Textarea
                id="installation_instructions"
                rows={5}
                placeholder={"1. Extract the archive\n2. Copy files into the game folder\n3. Launch the injector"}
                className="mt-2 font-mono text-[13px]"
                {...register("installation_instructions")}
              />
              <FieldError message={errors.installation_instructions?.message} />
            </div>

            <div>
              <Label htmlFor="requirements">Requirements</Label>
              <Textarea
                id="requirements"
                rows={3}
                placeholder="Game version, runtime, dependencies."
                className="mt-2"
                {...register("requirements")}
              />
              <FieldError message={errors.requirements?.message} />
            </div>

            <div>
              <Label htmlFor="source_url">Source code</Label>
              <Input
                id="source_url"
                type="url"
                inputMode="url"
                placeholder="https://github.com/user/repo"
                className="mt-2 font-mono text-[13px]"
                {...register("source_url")}
              />
              <p className="mt-1.5 text-[12px] text-faint">
                Optional. Links the release page to the original repository or source drop.
              </p>
              <FieldError message={errors.source_url?.message} />
            </div>

            <div>
              <Label htmlFor="changelog">Changelog</Label>
              <Textarea
                id="changelog"
                rows={4}
                placeholder="What changed in this version."
                className="mt-2"
                {...register("changelog")}
              />
              <FieldError message={errors.changelog?.message} />
            </div>
          </Card>
        </div>

        <aside className="space-y-6">
          <Card title="Publishing">
            <div>
              <Label htmlFor="status">Status</Label>
              <Select id="status" className="mt-2" {...register("status")}>
                {DOWNLOAD_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {STATUS_LABELS[status]}
                  </option>
                ))}
              </Select>
              <p className="mt-1.5 text-[11px] leading-relaxed text-faint">
                Published releases appear in the catalogue immediately.
              </p>
              <FieldError message={errors.status?.message} />
            </div>

            {isEdit && existing.data && (
              <dl className="space-y-2 border-t border-line pt-4 font-mono text-[11px]">
                <div className="flex justify-between gap-3">
                  <dt className="text-faint">Downloads</dt>
                  <dd className="text-muted">
                    {existing.data.download.download_count.toLocaleString("en")}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-faint">Created</dt>
                  <dd className="text-muted">
                    {new Date(existing.data.download.created_at).toLocaleDateString("en")}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-faint">Updated</dt>
                  <dd className="text-muted">
                    {new Date(existing.data.download.updated_at).toLocaleDateString("en")}
                  </dd>
                </div>
              </dl>
            )}

            <Button type="submit" className="w-full" disabled={saveMutation.isPending}>
              {saveMutation.isPending ? <Spinner /> : <Save />}
              Save release
            </Button>

            {isEdit && existing.data?.download.status === "published" && (
              <Button asChild variant="secondary" className="w-full">
                <Link
                  to={`/downloads/${existing.data.download.slug}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  <ExternalLink />
                  View public page
                </Link>
              </Button>
            )}

            {isEdit && (
              <p className="text-[11px] leading-relaxed text-faint">
                Replacing the file leaves the previous object in storage. Delete unused objects
                from the R2 console when cleaning up.
              </p>
            )}
          </Card>

          {isEdit && (
            <Card title="Danger zone" description="Deleting removes the record and its stored file.">
              <Button
                type="button"
                variant="destructive"
                className="w-full"
                onClick={() => setConfirmDelete(true)}
              >
                <Trash2 />
                Delete release
              </Button>
            </Card>
          )}
        </aside>
      </div>

      <div className="flex justify-end gap-2 border-t border-line pt-5 xl:hidden">
        <Button type="submit" disabled={saveMutation.isPending}>
          {saveMutation.isPending ? <Spinner /> : <Save />}
          Save release
        </Button>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="Delete this release?"
        description="The record and its stored file are removed permanently. This cannot be undone."
        busy={deleteMutation.isPending}
        onConfirm={() => {
          if (id) deleteMutation.mutate(id);
        }}
      />
    </form>
  );
}
