import { z } from "zod";
import { createRouter, publicQuery } from "../middleware.js";
import { getDb } from "../queries/connection.js";
import { engagementActions } from "../db/schema.js";
import { eq, and, desc } from "drizzle-orm";
import { aiRouter } from "../services/ai-router.js";
import { ComplianceEngine } from "../services/compliance.js";
import { scheduleJob } from "../services/scheduler.js";

export const engagementRouter = createRouter({
  // ── List engagement actions ──

  list: publicQuery
    .input(
      z.object({
        userId: z.number().int().positive(),
        status: z.enum(["pending", "approved", "completed", "failed", "rejected"]).optional(),
        limit: z.number().int().min(1).max(100).default(20),
      })
    )
    .query(async ({ input }) => {
      const db = getDb();
      const conditions = [eq(engagementActions.userId, input.userId)];
      if (input.status) {
        conditions.push(eq(engagementActions.status, input.status as any));
      }

      const items = await db
        .select()
        .from(engagementActions)
        .where(and(...conditions))
        .orderBy(desc(engagementActions.createdAt))
        .limit(input.limit);

      return { items };
    }),

  // ── Daily stats ──

  stats: publicQuery
    .input(z.object({ userId: z.number().int().positive() }))
    .query(async ({ input }) => {
      return ComplianceEngine.getDailyStats(input.userId);
    }),

  // ── Create AI-generated engagement action ──

  create: publicQuery
    .input(
      z.object({
        userId: z.number().int().positive(),
        actionType: z.enum(["like", "comment", "reply"]),
        targetPostUrn: z.string(),
        targetPostUrl: z.string().optional(),
        targetCommentUrn: z.string().optional(),
        context: z.string().optional(), // post content for context
        expertise: z.array(z.string()).optional(),
        tone: z.string().optional(),
        aiModel: z.enum(["gemini", "minimax"]).optional(),
      })
    )
    .mutation(async ({ input }) => {
      return doCreateEngagementAction(input);
    }),

  // ── Approve and schedule ──

  approve: publicQuery
    .input(
      z.object({
        id: z.number().int().positive(),
        userId: z.number().int().positive(),
        scheduleFor: z.string().datetime().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();

      // Update to approved
      await db
        .update(engagementActions)
        .set({ status: "approved" as any })
        .where(and(eq(engagementActions.id, input.id), eq(engagementActions.userId, input.userId)));

      // Schedule the job
      const scheduledFor = input.scheduleFor
        ? new Date(input.scheduleFor)
        : new Date(Date.now() + 60000); // Default: 1 min from now

      await scheduleJob(
        input.userId,
        "engagement_action",
        { actionId: input.id, userId: input.userId },
        scheduledFor
      );

      return { success: true, scheduledFor };
    }),

  // ── Reject ──

  reject: publicQuery
    .input(
      z.object({
        id: z.number().int().positive(),
        userId: z.number().int().positive(),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();
      await db
        .update(engagementActions)
        .set({ status: "rejected" as any })
        .where(and(eq(engagementActions.id, input.id), eq(engagementActions.userId, input.userId)));

      return { success: true };
    }),

  // ── Batch AI engagement for trending posts ──

  batchCreate: publicQuery
    .input(
      z.object({
        userId: z.number().int().positive(),
        hashtag: z.string(),
        expertise: z.array(z.string()),
        maxActions: z.number().int().min(1).max(10).default(5),
        actionTypes: z.array(z.enum(["like", "comment"])).default(["like"]),
        aiModel: z.enum(["gemini", "minimax"]).optional(),
      })
    )
    .mutation(async ({ input }) => {
      const user = await getDb().query.users.findFirst({
        where: (u, { eq: e }) => e(u.id, input.userId),
      });

      const model = input.aiModel || (user?.preferredAiModel as any) || "minimax";
      const tone = user?.toneOfVoice || "professional";

      // AI finds relevant posts
      const searchResult = await aiRouter.searchGrounding(
        `Find recent popular LinkedIn posts with hashtag #${input.hashtag} in ${input.expertise.join(", ")}. Return post URLs and brief summaries.`
      );

      // Parse post URLs (simplified)
      const postMatches = searchResult.answer.matchAll(
        /(https:\/\/www\.linkedin\.com\/[^\s]+)/g
      );
      const postUrls = Array.from(postMatches).map((m) => m[1]).slice(0, input.maxActions);

      const actions: Array<{ actionId: number; type: string; targetUrl: string }> = [];

      for (let i = 0; i < postUrls.length; i++) {
        const url = postUrls[i];
        const type = input.actionTypes[i % input.actionTypes.length];

        const result = await doCreateEngagementAction({
          userId: input.userId,
          actionType: type as any,
          targetPostUrn: url, // Using URL as URN placeholder
          targetPostUrl: url,
          context: searchResult.answer.slice(0, 500),
          expertise: input.expertise,
          tone,
          aiModel: model as any,
        });

        if (result.success && result.actionId) {
          actions.push({ actionId: result.actionId, type, targetUrl: url });
        }
      }

      return {
        actionsCreated: actions.length,
        actions,
        sources: searchResult.sources,
      };
    }),
});

async function doCreateEngagementAction(input: any) {
  const db = getDb();

  // Get user settings
  const user = await db.query.users.findFirst({
    where: (u, { eq: e }) => e(u.id, input.userId),
  });

  const model = input.aiModel || (user?.preferredAiModel as any) || "minimax";
  const tone = input.tone || user?.toneOfVoice || "professional";

  // For "like" actions, no need for AI
  let content = "";
  if (input.actionType === "comment" || input.actionType === "reply") {
    // Generate contextual comment
    const prompt = `Write a thoughtful LinkedIn ${input.actionType} on this post. 
Post context: ${input.context || "A LinkedIn post"}
My expertise: ${(input.expertise || []).join(", ")}
Tone: ${tone}

Rules:
- Be specific, reference the actual content
- Add value, don't be generic
- Max 300 characters for comments
- No "Great post!" - be insightful
- End with a question when appropriate`;

    const result = await aiRouter.generate(prompt, {
      model: model as any,
      complexity: "medium",
      temperature: 0.7,
      maxTokens: 200,
    });

    content = result.text.slice(0, 300);
  }

  // Check compliance
  const compliance = await ComplianceEngine.validateAction(
    input.userId,
    input.actionType,
    { content }
  );

  if (!compliance.allowed) {
    return {
      success: false,
      reason: compliance.reason,
      dailyStats: compliance.dailyStats,
    };
  }

  // Insert engagement action
  const result = await db.insert(engagementActions).values({
    userId: input.userId,
    actionType: input.actionType,
    targetPostUrn: input.targetPostUrn,
    targetPostUrl: input.targetPostUrl,
    targetCommentUrn: input.targetCommentUrn,
    content,
    status: "pending",
    aiGenerated: true,
    aiModelUsed: model,
  }).returning({ id: engagementActions.id });

  const actionId = result[0].id;

  return {
    success: true,
    actionId,
    content,
    dailyStats: compliance.dailyStats,
  };
}
