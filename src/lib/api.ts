import { supabase } from "@/lib/supabase";

export class ApiError extends Error {
  readonly status: number;
  readonly details?: Record<string, string[]>;

  constructor(message: string, status: number, details?: Record<string, string[]>) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

type ApiFetchOptions = Omit<RequestInit, "body"> & { json?: unknown; body?: BodyInit };

function extractMessage(payload: unknown, fallback: string): string {
  if (payload && typeof payload === "object" && "error" in payload) {
    const candidate = (payload as { error?: unknown }).error;
    if (typeof candidate === "string" && candidate.trim()) return candidate;
  }
  return fallback;
}

function extractDetails(payload: unknown): Record<string, string[]> | undefined {
  if (payload && typeof payload === "object" && "details" in payload) {
    const candidate = (payload as { details?: unknown }).details;
    if (candidate && typeof candidate === "object") {
      return candidate as Record<string, string[]>;
    }
  }
  return undefined;
}

export async function apiFetch<T>(path: string, options: ApiFetchOptions = {}): Promise<T> {
  const headers = new Headers(options.headers);
  let body = options.body;

  if (options.json !== undefined) {
    headers.set("Content-Type", "application/json");
    body = JSON.stringify(options.json);
  }

  const { data } = await supabase.auth.getSession();
  if (data.session?.access_token) {
    headers.set("Authorization", `Bearer ${data.session.access_token}`);
  }

  let response: Response;
  try {
    response = await fetch(path, { ...options, headers, body });
  } catch {
    throw new ApiError("Could not reach the server. Check your connection and try again.", 0);
  }

  if (!response.ok) {
    let payload: unknown = null;
    try {
      payload = await response.json();
    } catch {
      // Non-JSON error body; fall back to the status text.
    }
    const fallback = response.statusText || `Request failed (${response.status}).`;
    throw new ApiError(
      extractMessage(payload, fallback),
      response.status,
      extractDetails(payload),
    );
  }

  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

/** Uploads a file straight to R2 using a presigned PUT URL. */
export function uploadToR2(
  uploadUrl: string,
  file: File,
  contentType: string,
  onProgress?: (percent: number) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("PUT", uploadUrl, true);
    // Must match the content_type the server signed; browsers report "" for
    // .exe/.dll/.ipa, which would break the signature.
    request.setRequestHeader("Content-Type", contentType);

    request.upload.onprogress = (event) => {
      if (!event.lengthComputable) return;
      onProgress?.(Math.round((event.loaded / event.total) * 100));
    };

    request.onload = () => {
      if (request.status >= 200 && request.status < 300) {
        resolve();
        return;
      }
      reject(new Error(`Storage rejected the upload (HTTP ${request.status}).`));
    };
    request.onerror = () => reject(new Error("The upload failed. Check your connection and retry."));
    request.onabort = () => reject(new Error("The upload was cancelled."));

    request.send(file);
  });
}
