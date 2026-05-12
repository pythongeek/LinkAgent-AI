import { z } from "zod";
import { createRouter, publicQuery } from "../middleware.js";
import { getDb } from "../queries/connection.js";
import { topics } from "../db/schema.js";
import { eq, and, desc, gte } from "drizzle-orm";
import { aiRouter } from "../services/ai-router.js";
import { scheduleJob } from "../services/scheduler.js";

export const topicRouter = createRouter({
  // ── CRUD ──

  list: publicQuery
    .input(
      z.object({
        userId: z.number().int().positive(),
        status: z.enum(["new", "approved", "rejected", "used", "expired"]).optional(),
        limit: z.number().int().min(1).max(100).default(20),
      })
    )
    .query(async ({ input }) => {
      const db = getDb();
      const conditions = [eq(topics.userId, input.userId)];
      if (input.status) {
        conditions.push(eq(topics.status, input.status as any));
      }

      const items = await db
        .select()
        .from(topics)
        .where(and(...conditions))
        .orderBy(desc(topics.trendScore))
        .limit(input.limit);

      return { items };
    }),

  get: publicQuery
    .input(z.object({ id: z.number().int().positive() }))
    .query(async ({ input }) => {
      const db = getDb();
      return db.query.topics.findFirst({
        where: (t, { eq: e }) => e(t.id, input.id),
      });
    }),

  // ── AI Topic Research ──

  research: publicQuery
    .input(
      z.object({
        userId: z.number().int().positive(),
        expertiseAreas: z.array(z.string()).min(1),
        industry: z.string().optional(),
        count: z.number().int().min(1).max(20).default(10),
        aiModel: z.enum(["gemini", "minimax"]).optional(),
      })
    )
    .mutation(async ({ input }) => {
      const user = await getDb().query.users.findFirst({
        where: (u, { eq: e }) => e(u.id, input.userId),
      });

      const model = input.aiModel || (user?.preferredAiModel as any) || "gemini";

      // Use Gemini for research (search grounding)
      const query = `Research the latest trending LinkedIn content topics for a professional with expertise in: ${input.expertiseAreas.join(", ")}${input.industry ? `, working in the ${input.industry} industry` : ""}.

Return a JSON array of ${input.count} topics. Each topic must include:
- title (string, max 200 chars)
- description (string, max 500 chars)
- trend_score (number 1-100, how trending this is)
- engagement_prediction (number 1-100, likely engagement on LinkedIn)
- relevance_score (number 1-100, how relevant to the expertise)
- content_angle (string, specific angle to take)
- recommended_format (one of: text, image, video, document, poll, link)
- hashtags (array of 3-7 relevant hashtags)
- sources (array of real news/industry source URLs if available)`;

      const result = await aiRouter.searchGrounding(query);

      let topicList: any[] = [];
      try {
        const jsonMatch = result.answer.match(/\[[\s\S]*?\]/);
        if (jsonMatch) {
          topicList = JSON.parse(jsonMatch[0]);
        } else {
          // Fallback: try to parse from text
          topicList = parseTopicsFallback(result.answer, input.expertiseAreas);
        }
      } catch {
        topicList = parseTopicsFallback(result.answer, input.expertiseAreas);
      }

      // Insert into database
      const db = getDb();
      const insertedIds: number[] = [];

      for (const topic of topicList.slice(0, input.count)) {
        const hashtags = Array.isArray(topic.hashtags)
          ? topic.hashtags
          : typeof topic.hashtags === "string"
          ? topic.hashtags.split(/\s+/)
          : [];

        const sources = Array.isArray(topic.sources)
          ? topic.sources
          : result.sources.map((s) => s.url);

        const res = await db.insert(topics).values({
          userId: input.userId,
          title: (topic.title || "Untitled").toString().slice(0, 500),
          description: (topic.description || "").toString().slice(0, 2000),
          trendScore: clamp(topic.trend_score || 50),
          engagementPrediction: clamp(topic.engagement_prediction || 50),
          relevanceScore: clamp(topic.relevance_score || 50),
          contentAngle: (topic.content_angle || "").toString().slice(0, 1000),
          recommendedFormat: (topic.recommended_format as any) || "text",
          hashtags: JSON.stringify(hashtags.slice(0, 10)),
          sources: JSON.stringify(sources.slice(0, 10)),
          keywords: JSON.stringify(input.expertiseAreas),
          status: "new",
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
          researchQuery: query,
          aiModelUsed: result.sources.length > 0 ? "gemini+grounding" : model,
        }).returning({ id: topics.id });

        insertedIds.push(res[0].id);
      }

      return {
        topicsGenerated: topicList.length,
        insertedIds,
        sources: result.sources,
        modelUsed: "gemini",
      };
    }),

  // ── Approve / Reject ──

  approve: publicQuery
    .input(
      z.object({
        id: z.number().int().positive(),
        userId: z.number().int().positive(),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();
      await db
        .update(topics)
        .set({ status: "approved" as any, updatedAt: new Date() })
        .where(and(eq(topics.id, input.id), eq(topics.userId, input.userId)));

      return { success: true };
    }),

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
        .update(topics)
        .set({ status: "rejected" as any, updatedAt: new Date() })
        .where(and(eq(topics.id, input.id), eq(topics.userId, input.userId)));

      return { success: true };
    }),

  // ── Schedule Research Job ──

  scheduleResearch: publicQuery
    .input(
      z.object({
        userId: z.number().int().positive(),
        expertiseAreas: z.array(z.string()).min(1),
        scheduleFor: z.string().datetime(),
        recurring: z.boolean().default(false),
      })
    )
    .mutation(async ({ input }) => {
      const jobId = await scheduleJob(
        input.userId,
        "topic_research",
        {
          userId: input.userId,
          expertiseAreas: input.expertiseAreas,
        },
        new Date(input.scheduleFor)
      );

      return { jobId, scheduledFor: input.scheduleFor };
    }),

  // ── Delete expired ──

  cleanup: publicQuery
    .input(z.object({ userId: z.number().int().positive() }))
    .mutation(async ({ input }) => {
      const db = getDb();
      const now = new Date();

      const result = await db
        .update(topics)
        .set({ status: "expired" as any })
        .where(
          and(
            eq(topics.userId, input.userId),
            gte(topics.expiresAt, now)
          )
        );

      return { success: true };
    }),
});

// ── Helpers ──────────────────────────────────

function clamp(n: number): number {
  return Math.min(100, Math.max(1, Math.round(n)));
}

function parseTopicsFallback(text: string, expertiseAreas: string[]): any[] {
  const topics: any[] = [];
  const lines = text.split("\n").filter((l) => l.trim());

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.match(/^\d+\.\s/) || line.match(/^[-*]\s/)) {
      const title = line.replace(/^\d+\.\s*/, "").replace(/^[-*]\s*/, "").replace(/\*\*/g, "").trim();
      const description = lines[i + 1]?.replace(/\*\*/g, "").trim() || `Trending topic in ${expertiseAreas.join(", ")}`;

      if (title.length > 10) {
        topics.push({
          title,
          description,
          trend_score: 60 + Math.floor(Math.random() * 25),
          engagement_prediction: 55 + Math.floor(Math.random() * 20),
          relevance_score: 70 + Math.floor(Math.random() * 20),
          content_angle: title,
          recommended_format: "text",
          hashtags: expertiseAreas.map((e) => `#${e.replace(/\s/g, "").toLowerCase()}`),
          sources: [],
        });
      }
    }
  }

  return topics;
}
