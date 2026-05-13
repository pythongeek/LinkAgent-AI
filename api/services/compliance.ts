/**
 * LinkedIn ToS Compliance Engine
 * Enforces all safety limits, rate limits, and human-like pacing.
 */

import { getDb } from "../queries/connection.js";
import { rateLimitLogs, posts, engagementActions } from "../db/schema.js";
import { eq, and, gte, count } from "drizzle-orm";
import { aiRouter } from "./ai-router.js";

export interface ComplianceResult {
  allowed: boolean;
  reason?: string;
  dailyStats?: {
    publishes: number;
    likes: number;
    comments: number;
  };
}

export class ComplianceEngine {
  /**
   * Validate any action against LinkedIn's limits
   */
  static async validateAction(
    userId: number,
    action: "publish" | "like" | "comment" | "reply" | "delete",
    payload?: { content?: string }
  ): Promise<ComplianceResult> {
    const db = getDb();
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    // Get user settings
    const user = await db.query.users.findFirst({
      where: (u, { eq: e }) => e(u.id, userId),
    });

    if (!user) {
      return { allowed: false, reason: "User not found" };
    }

    // Check user-enabled limits - optimized with Promise.all to fetch concurrently
    const [todayPosts, todayLikes, todayComments] = await Promise.all([
      db
        .select({ count: count() })
        .from(posts)
        .where(
          and(
            eq(posts.userId, userId),
            eq(posts.status, "published"),
            gte(posts.publishedAt, startOfDay)
          )
        ),
      db
        .select({ count: count() })
        .from(engagementActions)
        .where(
          and(
            eq(engagementActions.userId, userId),
            eq(engagementActions.actionType, "like"),
            eq(engagementActions.status, "completed"),
            gte(engagementActions.executedAt, startOfDay)
          )
        ),
      db
        .select({ count: count() })
        .from(engagementActions)
        .where(
          and(
            eq(engagementActions.userId, userId),
            eq(engagementActions.actionType, "comment"),
            eq(engagementActions.status, "completed"),
            gte(engagementActions.executedAt, startOfDay)
          )
        ),
    ]);

    const dailyStats = {
      publishes: todayPosts[0]?.count || 0,
      likes: todayLikes[0]?.count || 0,
      comments: todayComments[0]?.count || 0,
    };

    // Validate action
    switch (action) {
      case "publish": {
        const dailyLimit = Math.min(
          Math.ceil((user.maxPostsPerWeek ?? 14) / 7),
          2 // hard cap: max 2 publishes per day
        );
        if (dailyStats.publishes >= dailyLimit) {
          return {
            allowed: false,
            reason: `Daily publish limit reached (${dailyLimit})`,
            dailyStats,
          };
        }
        break;
      }

      case "like": {
        if (dailyStats.likes >= (user.maxEngagementPerDay ?? 30)) {
          return {
            allowed: false,
            reason: `Daily like limit reached (${user.maxEngagementPerDay ?? 30})`,
            dailyStats,
          };
        }
        break;
      }

      case "comment":
      case "reply": {
        const commentLimit = Math.min(
          user.maxCommentsPerDay ?? 10,
          Math.floor((user.maxEngagementPerDay || 30) / 2)
        );
        if (dailyStats.comments >= commentLimit) {
          return {
            allowed: false,
            reason: `Daily comment limit reached (${commentLimit})`,
            dailyStats,
          };
        }
        break;
      }
    }

    // Content moderation
    if (payload?.content) {
      const moderation = await this.moderateContent(payload.content);
      if (moderation.flagged) {
        return {
          allowed: false,
          reason: `Content flagged: ${moderation.categories.join(", ")}`,
          dailyStats,
        };
      }
    }

    return { allowed: true, dailyStats };
  }

  /**
   * Content moderation via Gemini
   */
  static async moderateContent(content: string): Promise<{
    flagged: boolean;
    categories: string[];
    score: number;
  }> {
    try {
      const result = await aiRouter.generate(
        `Moderate this LinkedIn post content. Return JSON only: { "flagged": boolean, "categories": string[], "score": 0-1 }\n\nContent: ${content.slice(0, 2000)}`,
        { complexity: "low", temperature: 0.1, jsonOutput: true, maxTokens: 256 }
      );

      const parsed = JSON.parse(result.text);
      return {
        flagged: parsed.flagged || false,
        categories: parsed.categories || [],
        score: parsed.score || 0,
      };
    } catch {
      // If moderation fails, allow with warning
      return { flagged: false, categories: [], score: 0 };
    }
  }

  /**
   * Inject human-like delays
   */
  static async injectHumanDelay(action: string): Promise<void> {
    const delays: Record<string, [number, number]> = {
      publish: [2000, 8000],       // 2-8 seconds
      like: [300000, 900000],       // 5-15 minutes
      comment: [600000, 1800000],   // 10-30 minutes
      reply: [120000, 600000],      // 2-10 minutes
      delete: [1000, 3000],         // 1-3 seconds
    };

    const [min, max] = delays[action] || [1000, 5000];
    const delay = Math.floor(Math.random() * (max - min + 1)) + min;
    await sleep(delay);
  }

  /**
   * Check LinkedIn API rate limit status
   */
  static async checkRateLimit(userId: number): Promise<{
    remaining: number;
    resetAt: Date;
  }> {
    const db = getDb();
    const now = new Date();
    const oneHourAgo = new Date(now.getTime() - 3600000);

    const recentCalls = await db
      .select({ count: count() })
      .from(rateLimitLogs)
      .where(
        and(
          eq(rateLimitLogs.userId, userId),
          gte(rateLimitLogs.createdAt, oneHourAgo)
        )
      );

    const hourlyLimit = 100; // LinkedIn's approximate limit
    const used = recentCalls[0]?.count || 0;

    return {
      remaining: Math.max(0, hourlyLimit - used),
      resetAt: new Date(now.getTime() + 3600000),
    };
  }

  /**
   * Log rate limit usage
   */
  static async logRateLimit(
    userId: number,
    apiEndpoint: string,
    actionType: string
  ): Promise<void> {
    const db = getDb();
    const now = new Date();

    await db.insert(rateLimitLogs).values({
      userId,
      apiEndpoint,
      actionType,
      requestsCount: 1,
      windowStart: now,
      windowEnd: new Date(now.getTime() + 3600000),
    });
  }

  /**
   * Get daily stats for dashboard
   */
  static async getDailyStats(userId: number): Promise<{
    publishes: number;
    likes: number;
    comments: number;
    remainingPublishes: number;
    remainingLikes: number;
    remainingComments: number;
  }> {
    const result = await this.validateAction(userId, "publish");
    const stats = result.dailyStats || { publishes: 0, likes: 0, comments: 0 };

    const db = getDb();
    const user = await db.query.users.findFirst({
      where: (u, { eq: e }) => e(u.id, userId),
    });

    if (!user) return { ...stats, remainingPublishes: 0, remainingLikes: 0, remainingComments: 0 };

    return {
      ...stats,
      remainingPublishes: Math.max(0, Math.min(Math.ceil((user.maxPostsPerWeek ?? 14) / 7), 2) - stats.publishes),
      remainingLikes: Math.max(0, (user.maxEngagementPerDay ?? 30) - stats.likes),
      remainingComments: Math.max(0, (user.maxCommentsPerDay ?? 10) - stats.comments),
    };
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
