import { useRef, type ReactNode } from "react";
import { UploadCloud } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export function UploadField({
  id,
  label,
  description,
  accept,
  multiple = false,
  disabled = false,
  progress = null,
  onFiles,
  children,
}: {
  id: string;
  label: string;
  description: string;
  accept: string;
  multiple?: boolean;
  disabled?: boolean;
  progress?: number | null;
  onFiles: (files: File[]) => void;
  children?: ReactNode;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div>
      <Label htmlFor={id}>{label}</Label>
      <div
        className={cn(
          "mt-2 rounded-lg border border-dashed border-line bg-[#0c0c0f] p-4",
          disabled && "opacity-70",
        )}
      >
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={disabled}
            onClick={() => inputRef.current?.click()}
          >
            <UploadCloud />
            Choose file{multiple ? "s" : ""}
          </Button>
          <p className="text-[12px] leading-relaxed text-faint">{description}</p>
        </div>

        {progress !== null && (
          <div className="mt-3" aria-live="polite">
            <div className="h-1 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full bg-accent transition-[width] duration-200"
                style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
              />
            </div>
            <p className="mt-1.5 font-mono text-[11px] text-faint">Uploading — {progress}%</p>
          </div>
        )}

        {children && <div className="mt-3">{children}</div>}

        <input
          ref={inputRef}
          id={id}
          type="file"
          accept={accept}
          multiple={multiple}
          disabled={disabled}
          className="sr-only"
          onChange={(event) => {
            const files = Array.from(event.target.files ?? []);
            event.target.value = "";
            if (files.length > 0) onFiles(files);
          }}
        />
      </div>
    </div>
  );
}
