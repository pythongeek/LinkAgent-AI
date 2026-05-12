import { z } from "zod";
import { createRouter, publicQuery } from "../middleware.js";
import { processTick, scheduleJob, getPendingJobs } from "../services/scheduler.js";

export const cronRouter = createRouter({
  // ── Tick endpoint (called by Vercel Cron) ──
  // This is the single cron endpoint that processes all pending jobs
  tick: publicQuery
    .input(
      z.object({
        secret: z.string().optional(), // Validate cron secret
      }).optional()
    )
    .query(async ({ input }) => {
      // Verify secret if configured
      const expectedSecret = process.env.CRON_SECRET;
      if (expectedSecret && input?.secret !== expectedSecret) {
        throw new Error("Invalid cron secret");
      }

      const result = await processTick();
      return result;
    }),

  // ── Get pending jobs ──

  jobs: publicQuery
    .input(z.object({ userId: z.number().int().positive() }))
    .query(async ({ input }) => {
      return getPendingJobs(input.userId);
    }),

  // ── Schedule a custom job ──

  schedule: publicQuery
    .input(
      z.object({
        userId: z.number().int().positive(),
        jobType: z.enum([
          "publish_post",
          "engagement_action",
          "token_refresh",
          "analytics_sync",
          "topic_research",
          "content_plan",
          "profile_sync",
        ]),
        payload: z.record(z.string(), z.any()),
        scheduledFor: z.string().datetime(),
        maxRetries: z.number().int().min(0).max(10).default(3),
      })
    )
    .mutation(async ({ input }) => {
      const jobId = await scheduleJob(
        input.userId,
        input.jobType,
        input.payload,
        new Date(input.scheduledFor),
        input.maxRetries
      );

      return { jobId, scheduledFor: input.scheduledFor };
    }),

  // ── Status ──

  status: publicQuery.query(() => {
    return {
      status: "ok",
      mode: "tick",
      description: "Universal job scheduler via single cron endpoint",
      supportedJobs: [
        "publish_post",
        "engagement_action",
        "token_refresh",
        "analytics_sync",
        "topic_research",
        "content_plan",
        "profile_sync",
      ],
    };
  }),
});
