import type { VercelRequest, VercelResponse } from "@vercel/node";
import type { ZodType } from "zod";
import { ApiHttpError, isApiError } from "./errors.js";

type Handler = (req: VercelRequest, res: VercelResponse) => Promise<void> | void;

export function sendJson(res: VercelResponse, status: number, body: unknown): void {
  res.status(status);
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.send(JSON.stringify(body));
}

export function withHandler(handler: Handler): Handler {
  return async (req, res) => {
    try {
      await handler(req, res);
    } catch (error) {
      if (isApiError(error)) {
        sendJson(res, error.status, { error: error.message, details: error.details });
        return;
      }
      console.error("[api] unhandled error", error);
      sendJson(res, 500, { error: "Something went wrong on the server." });
    }
  };
}

export function requireMethod(
  req: VercelRequest,
  res: VercelResponse,
  allowed: string[],
): boolean {
  const method = req.method ?? "GET";
  if (allowed.includes(method)) return true;
  res.setHeader("Allow", allowed.join(", "));
  sendJson(res, 405, { error: `Method ${method} is not allowed on this endpoint.` });
  return false;
}

export function readJsonBody(req: VercelRequest): unknown {
  const body: unknown = req.body;

  if (body === null || body === undefined) return null;

  if (typeof body === "string") {
    if (!body.trim()) return null;
    try {
      return JSON.parse(body) as unknown;
    } catch {
      throw new ApiHttpError(400, "Request body must be valid JSON.");
    }
  }

  if (Buffer.isBuffer(body)) {
    try {
      return JSON.parse(body.toString("utf8")) as unknown;
    } catch {
      throw new ApiHttpError(400, "Request body must be valid JSON.");
    }
  }

  return body;
}

export function parseWith<T>(schema: ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (result.success) return result.data;

  const details: Record<string, string[]> = {};
  for (const issue of result.error.issues) {
    const key = issue.path.length > 0 ? issue.path.join(".") : "form";
    (details[key] ??= []).push(issue.message);
  }

  throw new ApiHttpError(400, "Some fields need attention.", details);
}

export function queryValue(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? "";
  return value ?? "";
}

export function clientIp(req: VercelRequest): string {
  const forwarded = req.headers["x-forwarded-for"];
  const raw = Array.isArray(forwarded) ? forwarded[0] : forwarded;
  if (raw) {
    const first = raw.split(",")[0]?.trim();
    if (first) return first;
  }
  return req.socket.remoteAddress ?? "unknown";
}
