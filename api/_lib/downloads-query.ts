import { z } from "zod";
import type { VercelRequest } from "@vercel/node";

export const ADMIN_PAGE_SIZE = 15;

export type AdminDownloadFilters = {
  q: string;
  status: "all" | "draft" | "published" | "archived";
  category: string;
  page: number;
};

export const downloadQuerySchema = z.object({
  q: z.string().trim().max(80).default(""),
  status: z.enum(["all", "draft", "published", "archived"]).default("all"),
  category: z.string().trim().max(60).default(""),
  page: z.coerce.number().int().min(1).max(10000).default(1),
});

export type DownloadQuery = z.infer<typeof downloadQuerySchema>;

export function readDownloadQuery(req: VercelRequest): DownloadQuery {
  const raw = {
    q: typeof req.query.q === "string" ? req.query.q : "",
    status: typeof req.query.status === "string" ? req.query.status : "all",
    category: typeof req.query.category === "string" ? req.query.category : "",
    page: typeof req.query.page === "string" ? req.query.page : "1",
  };

  const parsed = downloadQuerySchema.safeParse(raw);
  if (parsed.success) return parsed.data;
  return { q: "", status: "all", category: "", page: 1 };
}

export function toFilters(query: DownloadQuery): AdminDownloadFilters {
  return {
    q: query.q,
    status: query.status,
    category: query.category,
    page: query.page,
  };
}
