import { useEffect, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Media proxy URLs can fail (missing object, offline dev API). When they do,
 * the caller's fallback plate takes over instead of a broken image icon.
 */
export function MediaImage({
  src,
  alt,
  className,
  fallback,
  loading = "lazy",
}: {
  src: string | null | undefined;
  alt: string;
  className?: string;
  fallback: ReactNode;
  loading?: "lazy" | "eager";
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) return <>{fallback}</>;

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      draggable={false}
      onError={() => setFailed(true)}
      className={cn(className)}
    />
  );
}
