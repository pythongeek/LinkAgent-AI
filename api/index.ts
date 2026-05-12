/**
 * Vercel Serverless Function entry point.
 *
 * Exports the Hono app's fetch handler for Vercel's Edge/Node.js runtime.
 * This is separate from boot.ts (which is used for self-hosted Node.js).
 *
 * How it works:
 * - Vercel detects this file via vercel.json "functions" config
 * - All /api/* requests are routed here by vercel.json "rewrites"
 * - The Hono app handles routing internally (/api/trpc/*, /api/auth/*, etc.)
 */


import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { appRouter } from "./router.js";
import { createContext } from "./context.js";
// (Removed Kimi OAuth import)
import { Paths } from "./contracts/constants.js";
import { exchangeLinkedInCode, getProfile } from "./services/linkedin-api.js";
import { createLinkedInSession } from "./auth/auth.js";
import { processTick } from "./services/scheduler.js";

const app = new Hono();

// ── Request size limit ──
app.use(bodyLimit({ maxSize: 50 * 1024 * 1024 }));

// (Removed Kimi OAuth callback)

// ── tRPC API ──
app.use("/api/trpc/*", async (c) => {
  return fetchRequestHandler({
    endpoint: "/api/trpc",
    req: c.req.raw,
    router: appRouter,
    createContext,
  });
});

// ── LinkedIn OAuth Callback ──
app.get("/api/auth/linkedin/callback", async (c) => {
  const code = c.req.query("code");
  const state = c.req.query("state");
  const error = c.req.query("error");
  const errorDescription = c.req.query("error_description");

  if (error) {
    const params = new URLSearchParams({
      error,
      error_description: errorDescription || "",
    });
    return c.redirect(`/?${params.toString()}`, 302);
  }

  if (!code || !state) {
    return c.redirect("/?error=missing_params", 302);
  }

  try {


    const url = new URL(c.req.url);
    const redirectUri = `${url.protocol}//${url.host}/api/auth/linkedin/callback`;

    const tokenData = await exchangeLinkedInCode(code, redirectUri);
    const profile = await getProfile(tokenData.access_token) as any;

    const displayName =
      `${profile.localizedFirstName || ""} ${profile.localizedLastName || ""}`.trim() ||
      "LinkedIn User";
    const avatarUrl =
      profile.profilePicture?.["displayImage~"]?.elements?.[0]
        ?.identifiers?.[0]?.identifier || "";

    await createLinkedInSession(c, profile.id, displayName, avatarUrl);

    const params = new URLSearchParams({
      linkedin_connected: "1",
      linkedin_id: profile.id,
    });
    return c.redirect(`/?${params.toString()}`, 302);
  } catch (err: any) {
    console.error("[LinkedIn OAuth] Callback failed:", err.message);
    const params = new URLSearchParams({
      error: "linkedin_callback_failed",
      error_description: err.message || "Unknown error",
    });
    return c.redirect(`/?${params.toString()}`, 302);
  }
});

// ── Cron tick ──
app.get("/api/cron/tick", async (c) => {
  const secret = c.req.query("secret");
  const expectedSecret = process.env.CRON_SECRET;
  if (expectedSecret && secret !== expectedSecret) {
    return c.json({ error: "Invalid cron secret" }, 401);
  }

  const result = await processTick();
  return c.json(result);
});

// ── Catch-all for unknown /api/* routes ──
app.all("/api/*", (c) => c.json({ error: "Not Found" }, 404));

import { handle } from "hono/vercel";

// Export the Hono app wrapped for Vercel
const handler = handle(app);
export default handler;
export const GET = handler;
export const POST = handler;
export const PUT = handler;
export const PATCH = handler;
export const DELETE = handler;
export const OPTIONS = handler;

