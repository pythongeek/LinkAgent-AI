import "dotenv/config";
import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import type { HttpBindings } from "@hono/node-server";
import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { appRouter } from "./router.js";
import { createContext } from "./context.js";
import { env } from "./lib/env.js";
// (Removed Kimi OAuth import)
import { Paths } from "./contracts/constants.js";

const app = new Hono<{ Bindings: HttpBindings }>();

app.use(bodyLimit({ maxSize: 50 * 1024 * 1024 }));
// (Removed Kimi OAuth callback)
app.use("/api/trpc/*", async (c) => {
  return fetchRequestHandler({
    endpoint: "/api/trpc",
    req: c.req.raw,
    router: appRouter,
    createContext,
  });
});
// ── Cron Endpoint (single tick for all scheduled jobs) ──
app.get("/api/cron/tick", async (c) => {
  // Optional secret validation
  const secret = c.req.query("secret");
  const expectedSecret = process.env.CRON_SECRET;
  if (expectedSecret && secret !== expectedSecret) {
    return c.json({ error: "Invalid cron secret" }, 401);
  }

  const { processTick } = await import("./services/scheduler");
  const result = await processTick();
  return c.json(result);
});

// ── LinkedIn OAuth Callback ──
app.get("/api/auth/linkedin/callback", async (c) => {
  const code = c.req.query("code");
  const state = c.req.query("state");
  const error = c.req.query("error");
  const errorDescription = c.req.query("error_description");

  if (error) {
    // Redirect to frontend with error info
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
    const { exchangeLinkedInCode, getProfile } = await import(
      "./services/linkedin-api"
    );
    const { createLinkedInSession } = await import("./auth/auth");

    // Build the redirect URI from the current request URL
    const url = new URL(c.req.url);
    const redirectUri = `${url.protocol}//${url.host}/api/auth/linkedin/callback`;

    // Exchange code for token
    const tokenData = await exchangeLinkedInCode(code, redirectUri);

    // Fetch LinkedIn profile
    const profile = await getProfile(tokenData.access_token) as any;
    const displayName =
      `${profile.localizedFirstName || ""} ${profile.localizedLastName || ""}`.trim() ||
      "LinkedIn User";
    const avatarUrl =
      profile.profilePicture?.["displayImage~"]?.elements?.[0]
        ?.identifiers?.[0]?.identifier || "";

    // Create session and set cookie
    await createLinkedInSession(c, profile.id, displayName, avatarUrl);

    // Store the access token for API calls — redirect to frontend
    // The frontend will call linkedin.exchangeCode tRPC mutation with the DB user id
    // We pass the linkedin_id so the frontend can finalize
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

app.all("/api/*", (c) => c.json({ error: "Not Found" }, 404));

export default app;

if (env.isProduction) {
  const { serve } = await import("@hono/node-server");
  const { serveStaticFiles } = await import("./lib/vite");
  serveStaticFiles(app);

  const port = parseInt(process.env.PORT || "3000");
  serve({ fetch: app.fetch, port }, () => {
    console.log(`Server running on http://localhost:${port}/`);
  });
}
