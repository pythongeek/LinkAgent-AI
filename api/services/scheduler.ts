/**
 * Universal Job Scheduler
 * Uses a single Vercel cron trigger to process all pending jobs.
 * This bypasses Vercel's 2-cron limit on the free tier.
 * 
 * Strategy: One cron job (e.g., every 5 min) hits /api/cron/tick.
 * That endpoint queries the scheduled_jobs table for pending jobs
 * whose scheduled_for time has arrived, and executes them.
 */

import { getDb } from "../queries/connection.js";
import { scheduledJobs, posts, linkedInTokens, engagementActions, topics } from "../db/schema.js";
import { eq, and, lte, asc } from "drizzle-orm";
import { aiRouter } from "./ai-router.js";
import { ComplianceEngine } from "./compliance.js";
import {
  createTextPost,
  createImagePost,
  createVideoPost,
  createDocumentPost,
  createPollPost,
  createLinkPost,
  uploadImage,
  likePost,
  commentOnPost,
  refreshLinkedInToken,
} from "./linkedin-api.js";

interface JobExecutor {
  (jobId: number, payload: any): Promise<void>;
}

// ── Main Tick ────────────────────────────────

export async function processTick(): Promise<{
  processed: number;
  results: Array<{ jobId: number; status: string; error?: string }>;
}> {
  const db = getDb();
  const now = new Date();

  // Fetch all pending jobs that are due
  const jobs = await db
    .select()
    .from(scheduledJobs)
    .where(
      and(
        eq(scheduledJobs.status, "pending"),
        lte(scheduledJobs.scheduledFor, now)
      )
    )
    .orderBy(asc(scheduledJobs.scheduledFor))
    .limit(20);

  const results: Array<{ jobId: number; status: string; error?: string }> = [];

  for (const job of jobs) {
    try {
      // Mark as processing
      await db
        .update(scheduledJobs)
        .set({ status: "processing" })
        .where(eq(scheduledJobs.id, job.id));

      // Execute the job
      const executor = jobExecutors[job.jobType];
      if (executor) {
        await executor(job.id, JSON.parse(job.payload || "{}"));
      } else {
        throw new Error(`Unknown job type: ${job.jobType}`);
      }

      await db
        .update(scheduledJobs)
        .set({ status: "completed", processedAt: new Date() })
        .where(eq(scheduledJobs.id, job.id));

      results.push({ jobId: job.id, status: "completed" });
    } catch (error: any) {
      const retryCount = (job.retryCount || 0) + 1;
      const maxRetries = job.maxRetries || 3;

      if (retryCount >= maxRetries) {
        await db
          .update(scheduledJobs)
          .set({
            status: "failed",
            errorMessage: error.message,
            retryCount,
            processedAt: new Date(),
          })
          .where(eq(scheduledJobs.id, job.id));
      } else {
        // Retry with exponential backoff
        const backoff = Math.pow(2, retryCount) * 60000; // 2^retry minutes
        await db
          .update(scheduledJobs)
          .set({
            status: "retrying",
            retryCount,
            errorMessage: error.message,
            scheduledFor: new Date(Date.now() + backoff),
          })
          .where(eq(scheduledJobs.id, job.id));
      }

      results.push({ jobId: job.id, status: "failed", error: error.message });
    }

    // Human-like delay between jobs
    await sleep(2000 + Math.random() * 3000);
  }

  return { processed: jobs.length, results };
}

// ── Job Executors ────────────────────────────

const jobExecutors: Record<string, JobExecutor> = {
  // ── Publish a scheduled post ──
  publish_post: async (_jobId, payload) => {
    const { postId, userId } = payload;
    const db = getDb();

    // 1. Compliance check
    const compliance = await ComplianceEngine.validateAction(userId, "publish", {
      content: payload.commentary,
    });
    if (!compliance.allowed) {
      throw new Error(`Compliance blocked: ${compliance.reason}`);
    }

    // 2. Get LinkedIn token
    const token = await db.query.linkedInTokens.findFirst({
      where: (t, { and: a, eq: e }) =>
        a(e(t.userId, userId), e(t.isActive, true)),
    });
    if (!token?.accessToken) {
      throw new Error("No active LinkedIn token");
    }

    // 3. Get post
    const post = await db.query.posts.findFirst({
      where: (p, { eq: e }) => e(p.id, postId),
    });
    if (!post) throw new Error("Post not found");

    // 4. Mark as publishing
    await db
      .update(posts)
      .set({ status: "publishing" })
      .where(eq(posts.id, postId));

    // 5. Upload media if needed
    let assetUrns: string[] = [];
    const memberUrn = token.memberUrn;

    if (post.mediaUrls && post.contentType !== "text" && post.contentType !== "link" && post.contentType !== "poll") {
      const urls = JSON.parse(post.mediaUrls as string) as string[];
      for (const url of urls) {
        try {
          const res = await fetch(url);
          const buf = Buffer.from(await res.arrayBuffer());
          const urn = await uploadImage(token.accessToken, buf, memberUrn || "");
          assetUrns.push(urn);
        } catch (e: any) {
          console.error("Media upload error:", e.message);
        }
      }
    }

    // 6. Human-like delay
    await ComplianceEngine.injectHumanDelay("publish");

    // 7. Publish to LinkedIn
    let linkedInUrn: string;
    const authorUrn = memberUrn || `urn:li:person:${token.memberUrn}`;

    switch (post.contentType) {
      case "text":
        ({ urn: linkedInUrn } = await createTextPost(token.accessToken, {
          authorUrn,
          commentary: post.commentary || "",
          visibility: (post.visibility as any) || "PUBLIC",
        }));
        break;

      case "image":
      case "multi_image":
        ({ urn: linkedInUrn } = await createImagePost(token.accessToken, {
          authorUrn,
          commentary: post.commentary || "",
          imageUrns: assetUrns,
        }));
        break;

      case "video":
        ({ urn: linkedInUrn } = await createVideoPost(token.accessToken, {
          authorUrn,
          commentary: post.commentary || "",
          videoUrn: assetUrns[0],
        }));
        break;

      case "document":
        ({ urn: linkedInUrn } = await createDocumentPost(token.accessToken, {
          authorUrn,
          commentary: post.commentary || "",
          documentUrn: assetUrns[0],
        }));
        break;

      case "poll": {
        const pollOptions = JSON.parse((post.pollOptions as string) || "[]") as string[];
        ({ urn: linkedInUrn } = await createPollPost(token.accessToken, {
          authorUrn,
          commentary: post.commentary || "",
          options: pollOptions,
          durationHours: post.pollDurationHours || 72,
        }));
        break;
      }

      case "link":
        ({ urn: linkedInUrn } = await createLinkPost(token.accessToken, {
          authorUrn,
          commentary: post.commentary || "",
          linkUrl: post.linkUrl || "",
        }));
        break;

      default:
        throw new Error(`Unsupported content type: ${post.contentType}`);
    }

    // 8. Log rate limit
    await ComplianceEngine.logRateLimit(userId, "/rest/posts", "publish");

    // 9. Update post status
    await db
      .update(posts)
      .set({
        status: "published",
        publishedAt: new Date(),
        linkedinPostUrn: linkedInUrn,
        mediaAssetUrns: JSON.stringify(assetUrns),
      })
      .where(eq(posts.id, postId));
  },

  // ── Execute engagement action ──
  engagement_action: async (_jobId, payload) => {
    const { actionId, userId } = payload;
    const db = getDb();

    // 1. Get action
    const action = await db.query.engagementActions.findFirst({
      where: (a, { eq: e }) => e(a.id, actionId),
    });
    if (!action) throw new Error("Action not found");

    // 2. Compliance check
    const compliance = await ComplianceEngine.validateAction(
      userId,
      action.actionType as any,
      { content: action.content || undefined }
    );
    if (!compliance.allowed) {
      throw new Error(`Compliance blocked: ${compliance.reason}`);
    }

    // 3. Get token
    const token = await db.query.linkedInTokens.findFirst({
      where: (t, { and: a, eq: e }) =>
        a(e(t.userId, userId), e(t.isActive, true)),
    });
    if (!token?.accessToken) throw new Error("No active LinkedIn token");

    // 4. Execute
    await ComplianceEngine.injectHumanDelay(action.actionType);

    const memberUrn = token.memberUrn || "";

    if (action.actionType === "like" && action.targetPostUrn) {
      await likePost(token.accessToken, action.targetPostUrn, memberUrn);
    } else if (action.actionType === "comment" && action.targetPostUrn) {
      await commentOnPost(
        token.accessToken,
        action.targetPostUrn,
        action.content || "",
        memberUrn
      );
    }

    // 5. Log rate limit
    await ComplianceEngine.logRateLimit(
      userId,
      `/rest/socialActions`,
      action.actionType
    );

    // 6. Update status
    await db
      .update(engagementActions)
      .set({ status: "completed", executedAt: new Date() })
      .where(eq(engagementActions.id, actionId));
  },

  // ── Refresh LinkedIn token ──
  token_refresh: async (_jobId, payload) => {
    const { userId, refreshToken } = payload;
    const db = getDb();

    const data = await refreshLinkedInToken(refreshToken);

    await db
      .update(linkedInTokens)
      .set({
        accessToken: data.access_token,
        tokenExpiresAt: new Date(Date.now() + data.expires_in * 1000),
        refreshToken: data.refresh_token || refreshToken,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(linkedInTokens.userId, userId),
          eq(linkedInTokens.isActive, true)
        )
      );
  },

  // ── Topic Research ──
  topic_research: async (_jobId, payload) => {
    const { userId, expertiseAreas, count = 10 } = payload;
    const db = getDb();

    // Use Gemini with search grounding
    const query = `Find trending topics for LinkedIn content about: ${expertiseAreas.join(", ")}. 
Return ${count} topic suggestions as JSON array with fields: title, description, trend_score (1-100), 
engagement_prediction (1-100), content_angle, recommended_format (text/image/video/document/poll), 
hashtags (array), sources (array).`;

    const result = await aiRouter.searchGrounding(query);

    let topicsList: any[] = [];
    try {
      const jsonMatch = result.answer.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        topicsList = JSON.parse(jsonMatch[0]);
      }
    } catch {
      // Parse line-by-line fallback
      topicsList = parseTopicsFromText(result.answer, expertiseAreas);
    }

    // Insert topics
    for (const topic of topicsList.slice(0, count)) {
      await db.insert(topics).values({
        userId,
        title: topic.title?.slice(0, 500) || "Untitled",
        description: topic.description || result.answer.slice(0, 500),
        trendScore: Math.min(100, Math.max(1, topic.trend_score || 50)),
        engagementPrediction: Math.min(100, Math.max(1, topic.engagement_prediction || 50)),
        contentAngle: topic.content_angle || "",
        recommendedFormat: (topic.recommended_format as any) || "text",
        hashtags: JSON.stringify(topic.hashtags || []),
        sources: JSON.stringify(topic.sources || result.sources.map((s) => s.url) || []),
        keywords: JSON.stringify(expertiseAreas),
        status: "new",
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        researchQuery: query,
        aiModelUsed: "gemini",
      });
    }
  },

  // ── Content Planning ──
  content_plan: async (_jobId, payload) => {
    const { userId } = payload;
    const db = getDb();

    // Fetch approved topics
    const topicList = await db
      .select()
      .from(topics)
      .where(and(eq(topics.userId, userId), eq(topics.status, "approved")));

    if (topicList.length === 0) return;

    // Use MiniMax to plan the calendar
    const planResult = await aiRouter.generate(
      `Plan a LinkedIn content calendar. Topics:\n${topicList
        .map((t, i) => `${i + 1}. ${t.title} (${t.recommendedFormat})`)
        .join("\n")}

Return a JSON array with: topicId, scheduled_day (1-7), optimal_hour (0-23), 
content_type (text/image/video/document/poll), rationale.`,
      { complexity: "medium", temperature: 0.3, jsonOutput: true }
    );

    let plan: any[] = [];
    try {
      const jsonMatch = planResult.text.match(/\[[\s\S]*\]/);
      if (jsonMatch) plan = JSON.parse(jsonMatch[0]);
    } catch {
      return;
    }

    // Create scheduled posts
    const now = new Date();
    for (const item of plan) {
      const topic = topicList.find((t) => t.id === item.topicId);
      if (!topic) continue;

      const scheduledDate = new Date(now);
      scheduledDate.setDate(scheduledDate.getDate() + (item.scheduled_day || 1));
      scheduledDate.setHours(item.optimal_hour || 9, 0, 0, 0);

      await db.insert(posts).values({
        userId,
        status: "scheduled",
        contentType: item.content_type || topic.recommendedFormat || "text",
        title: topic.title?.slice(0, 300),
        commentary: `Draft for: ${topic.title}`,
        scheduledAt: scheduledDate,
        topicId: topic.id,
        createdByAgent: "planner",
        aiModelUsed: planResult.modelUsed,
      });

      // Mark topic as used
      await db
        .update(topics)
        .set({ status: "used", scheduledFor: scheduledDate })
        .where(eq(topics.id, topic.id));
    }
  },

  // ── Analytics Sync ──
  analytics_sync: async (_jobId, payload) => {
    // Placeholder: would sync analytics from LinkedIn API
    console.log("Analytics sync for user:", payload.userId);
  },

  // ── Profile Sync ──
  profile_sync: async (_jobId, payload) => {
    // Placeholder: would sync profile data from LinkedIn API
    console.log("Profile sync for user:", payload.userId);
  },
};

// ── Helpers ──────────────────────────────────

function parseTopicsFromText(text: string, expertiseAreas: string[]): any[] {
  const lines = text.split("\n").filter((l) => l.trim());
  const topics: any[] = [];

  for (let i = 0; i < Math.min(lines.length, 15); i++) {
    const line = lines[i];
    if (line.match(/^\d+\./) || line.match(/^-/)) {
      const title = line.replace(/^\d+\.\s*/, "").replace(/^-\s*/, "").slice(0, 200);
      topics.push({
        title,
        description: `Trending topic in ${expertiseAreas.join(", ")}`,
        trend_score: 60 + Math.floor(Math.random() * 30),
        engagement_prediction: 55 + Math.floor(Math.random() * 25),
        content_angle: title,
        recommended_format: "text",
        hashtags: expertiseAreas.map((e) => `#${e.replace(/\s/g, "")}`),
        sources: [],
      });
    }
  }

  return topics;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ── Public API ───────────────────────────────

export async function scheduleJob(
  userId: number,
  jobType: string,
  payload: any,
  scheduledFor: Date,
  maxRetries = 3
): Promise<number> {
  const db = getDb();

  const result = await db.insert(scheduledJobs).values({
    userId,
    jobType: jobType as any,
    payload: JSON.stringify(payload),
    status: "pending",
    scheduledFor,
    maxRetries,
  }).returning({ id: scheduledJobs.id });

  return result[0].id;
}

export async function cancelJob(jobId: number, userId: number): Promise<void> {
  const db = getDb();
  await db
    .update(scheduledJobs)
    .set({ status: "cancelled" as any })
    .where(
      and(
        eq(scheduledJobs.id, jobId),
        eq(scheduledJobs.userId, userId)
      )
    );
}

export async function getPendingJobs(userId: number) {
  const db = getDb();
  return db
    .select()
    .from(scheduledJobs)
    .where(
      and(
        eq(scheduledJobs.userId, userId),
        eq(scheduledJobs.status, "pending")
      )
    )
    .orderBy(asc(scheduledJobs.scheduledFor));
}
