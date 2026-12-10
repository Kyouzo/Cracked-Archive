import type { VercelRequest } from "@vercel/node";
import { adminClient } from "./supabase.js";
import { ApiHttpError } from "./errors.js";

export type AdminUser = {
  id: string;
  email: string | null;
};

export async function requireAdmin(req: VercelRequest): Promise<AdminUser> {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    throw new ApiHttpError(401, "Sign in to continue.");
  }

  const token = header.slice("Bearer ".length).trim();
  if (!token) throw new ApiHttpError(401, "Sign in to continue.");

  const supabase = adminClient();
  const { data: userData, error: userError } = await supabase.auth.getUser(token);

  if (userError || !userData.user) {
    throw new ApiHttpError(401, "Your session has expired. Sign in again.");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", userData.user.id)
    .maybeSingle();

  if (profileError) {
    console.error("[auth] profile lookup failed", profileError);
    throw new ApiHttpError(500, "Could not verify administrator access.");
  }

  if (profile?.role !== "admin") {
    throw new ApiHttpError(403, "Administrator access is required.");
  }

  return { id: userData.user.id, email: userData.user.email ?? null };
}
