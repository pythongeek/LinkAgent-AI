import { z } from "zod";
import { createRouter, publicQuery } from "../middleware.js";
import { getDb } from "../queries/connection.js";
import { posts, topics, engagementActions, scheduledJobs } from "../db/schema.js";
import { eq, and, desc, count, sql, gte } from "drizzle-orm";
import { ComplianceEngine } from "../services/compliance.js";

export const dashboardRouter = createRouter({
  // ── Full dashboard data ──

  overview: publicQuery
    .input(z.object({ userId: z.number().int().positive() }))
    .query(async ({ input }) => {
      const db = getDb();
      const uid = input.userId;

      const now = new Date();
      const weekLater = new Date(now.getTime() + 7 * 86400000);

      // Execute independent queries concurrently
      const [
        postCounts,
        topicCounts,
        engagementCounts,
        pendingJobs,
        upcomingPosts,
        compliance,
        publishedPosts
      ] = await Promise.all([
        db
          .select({
            status: posts.status,
            count: count(),
          })
          .from(posts)
          .where(eq(posts.userId, uid))
          .groupBy(posts.status),
        db
          .select({
            status: topics.status,
            count: count(),
          })
          .from(topics)
          .where(eq(topics.userId, uid))
          .groupBy(topics.status),
        db
          .select({
            status: engagementActions.status,
            count: count(),
          })
          .from(engagementActions)
          .where(eq(engagementActions.userId, uid))
          .groupBy(engagementActions.status),
        db
          .select({ count: count() })
          .from(scheduledJobs)
          .where(
            and(
              eq(scheduledJobs.userId, uid),
              eq(scheduledJobs.status, "pending")
            )
          ),
        db
          .select()
          .from(posts)
          .where(
            and(
              eq(posts.userId, uid),
              eq(posts.status, "scheduled"),
              gte(posts.scheduledAt, now),
              sql`${posts.scheduledAt} <= ${weekLater}`
            )
          )
          .orderBy(posts.scheduledAt)
          .limit(5),
        ComplianceEngine.getDailyStats(uid),
        db
          .select()
          .from(posts)
          .where(and(eq(posts.userId, uid), eq(posts.status, "published")))
      ]);

      const postsByStatus = Object.fromEntries(
        postCounts.map((p) => [p.status, p.count])
      ) as Record<string, number>;

      const topicsByStatus = Object.fromEntries(
        topicCounts.map((t) => [t.status, t.count])
      ) as Record<string, number>;

      const engagementByStatus = Object.fromEntries(
        engagementCounts.map((e) => [e.status, e.count])
      ) as Record<string, number>;

      const totalImpressions = publishedPosts.reduce((s, p) => s + (p.impressions || 0), 0);
      const totalLikes = publishedPosts.reduce((s, p) => s + (p.likes || 0), 0);
      const totalComments = publishedPosts.reduce((s, p) => s + (p.comments || 0), 0);
      const totalShares = publishedPosts.reduce((s, p) => s + (p.shares || 0), 0);

      return {
        posts: {
          total: Object.values(postsByStatus).reduce((a, b) => a + b, 0),
          byStatus: postsByStatus,
          upcoming: upcomingPosts,
        },
        topics: {
          total: Object.values(topicsByStatus).reduce((a, b) => a + b, 0),
          byStatus: topicsByStatus,
        },
        engagement: {
          total: Object.values(engagementByStatus).reduce((a, b) => a + b, 0),
          byStatus: engagementByStatus,
        },
        jobs: {
          pending: pendingJobs[0]?.count || 0,
        },
        compliance,
        analytics: {
          totalImpressions,
          totalLikes,
          totalComments,
          totalShares,
          publishedCount: publishedPosts.length,
          avgEngagement: publishedPosts.length > 0
            ? ((totalLikes + totalComments + totalShares) / publishedPosts.length).toFixed(1)
            : "0",
        },
      };
    }),

  // ── Activity feed ──

  activity: publicQuery
    .input(
      z.object({
        userId: z.number().int().positive(),
        limit: z.number().int().min(1).max(50).default(20),
      })
    )
    .query(async ({ input }) => {
      const db = getDb();

      // Get recent posts and engagement actions concurrently
      const [recentPosts, recentEngagement] = await Promise.all([
        db
          .select()
          .from(posts)
          .where(eq(posts.userId, input.userId))
          .orderBy(desc(posts.createdAt))
          .limit(input.limit),
        db
          .select()
          .from(engagementActions)
          .where(eq(engagementActions.userId, input.userId))
          .orderBy(desc(engagementActions.createdAt))
          .limit(input.limit)
      ]);

      // Merge and sort
      const activities = [
        ...recentPosts.map((p) => ({
          type: "post" as const,
          id: p.id,
          title: p.title || `${p.contentType} post`,
          status: p.status,
          createdAt: p.createdAt,
          meta: p.contentType,
        })),
        ...recentEngagement.map((e) => ({
          type: "engagement" as const,
          id: e.id,
          title: `${e.actionType} on post`,
          status: e.status,
          createdAt: e.createdAt,
          meta: e.aiGenerated ? "AI-generated" : "Manual",
        })),
      ].sort((a, b) => {
        const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return bTime - aTime;
      });

      return { items: activities.slice(0, input.limit) };
    }),
});
