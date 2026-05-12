import { authRouter } from "./auth-router.js";
import { createRouter, publicQuery } from "./middleware.js";

// Feature routers
import { linkedinRouter } from "./routers/linkedin-router.js";
import { postRouter } from "./routers/post-router.js";
import { topicRouter } from "./routers/topic-router.js";
import { engagementRouter } from "./routers/engagement-router.js";
import { profileRouter } from "./routers/profile-router.js";
import { aiTrpcRouter } from "./routers/ai-router-trpc.js";
import { cronRouter } from "./routers/cron-router.js";
import { dashboardRouter } from "./routers/dashboard-router.js";

export const appRouter = createRouter({
  // Health check
  ping: publicQuery.query(() => ({ ok: true, ts: Date.now() })),

  // Auth
  auth: authRouter,

  // LinkedIn OAuth & API
  linkedin: linkedinRouter,

  // Content posts
  post: postRouter,

  // Topic research
  topic: topicRouter,

  // Engagement actions
  engagement: engagementRouter,

  // Profile optimization
  profile: profileRouter,

  // AI model switching
  ai: aiTrpcRouter,

  // Cron/scheduler
  cron: cronRouter,

  // Dashboard analytics
  dashboard: dashboardRouter,
});

export type AppRouter = typeof appRouter;
