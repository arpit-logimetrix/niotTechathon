import { withSupabase } from "@supabase/server";
import { portalRoutes } from "@/server/portal-api";
import { adminRoutes } from "@/server/admin-api";
import { evaluatorRoutes } from "@/server/evaluator-api";
import { phase2Routes } from "@/server/phase2-api";
import type { FetchHandler } from "@/server/fetch-handler";

/**
 * Server API endpoints, mounted by src/server.ts ahead of SSR (its worker
 * `fetch` shape is exactly what `withSupabase` produces).
 *
 * `withSupabase` (from @supabase/server) validates auth per its `auth` mode
 * before our handler runs, and hands us:
 * - ctx.supabase       — RLS-scoped client (as the calling user)
 * - ctx.supabaseAdmin  — service client, bypasses RLS (SUPABASE_SECRET_KEY)
 * It reads SUPABASE_URL / SUPABASE_PUBLISHABLE_KEY / SUPABASE_SECRET_KEY /
 * SUPABASE_JWKS_URL from the environment (.env locally, Vercel env in prod).
 *
 * The anonymous one-shot registration intake and its `registrations` table have
 * been removed entirely — the client's requirements moved to an authenticated
 * applicant-portal model (organizations + phase1_submissions +
 * phase2_submissions; see src/server/portal-api.ts). `/register` is now
 * organization signup, not a submission endpoint.
 */

/** Deploy smoke-check: confirms the server runtime + env wiring is alive. */
const health: FetchHandler = withSupabase({ auth: "none" }, async () =>
  Response.json({ status: "ok" }),
);

const routes: Record<string, FetchHandler> = {
  "/api/health": health,
  ...portalRoutes,
  ...adminRoutes,
  ...evaluatorRoutes,
  ...phase2Routes,
};

/** Returns a Response for /api/* paths, or null to fall through to SSR. */
export function handleApiRequest(request: Request): Response | Promise<Response> | null {
  const { pathname } = new URL(request.url);
  if (!pathname.startsWith("/api/")) return null;
  const handler = routes[pathname];
  if (!handler) return Response.json({ error: "Not found" }, { status: 404 });
  return handler(request);
}
