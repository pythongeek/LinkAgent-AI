import { z } from "zod";
import { createRouter, publicQuery } from "../middleware.js";
import { getDb } from "../queries/connection.js";
import { posts } from "../db/schema.js";
import { eq, and, desc } from "drizzle-orm";
import { aiRouter } from "../services/ai-router.js";
import { scheduleJob } from "../services/scheduler.js";
// import { ComplianceEngine } from "../services/compliance.js";

export const postRouter = createRouter({
  // ── CRUD ──

  list: publicQuery
    .input(
      z.object({
        userId: z.number().int().positive(),
        status: z.enum(["draft", "scheduled", "pending_approval", "published", "failed", "cancelled"]).optional(),
        contentType: z.string().optional(),
        limit: z.number().int().min(1).max(100).default(20),
        offset: z.number().int().min(0).default(0),
      })
    )
    .query(async ({ input }) => {
      const db = getDb();
      const conditions = [eq(posts.userId, input.userId)];

      if (input.status) {
        conditions.push(eq(posts.status, input.status as any));
      }
      if (input.contentType) {
        conditions.push(eq(posts.contentType, input.contentType as any));
      }

      const items = await db
        .select()
        .from(posts)
        .where(and(...conditions))
        .orderBy(desc(posts.createdAt))
        .limit(input.limit)
        .offset(input.offset);

      const countResult = await db
        .select({ count: posts.id })
        .from(posts)
        .where(and(...conditions));

      return { items, total: countResult.length };
    }),

  get: publicQuery
    .input(z.object({ id: z.number().int().positive() }))
    .query(async ({ input }) => {
      const db = getDb();
      return db.query.posts.findFirst({
        where: (p, { eq: e }) => e(p.id, input.id),
      });
    }),

  create: publicQuery
    .input(
      z.object({
        userId: z.number().int().positive(),
        title: z.string().max(300).optional(),
        commentary: z.string().max(3000).optional(),
        contentType: z.enum(["text", "image", "multi_image", "video", "document", "link", "poll"]).default("text"),
        mediaUrls: z.array(z.string().url()).optional(),
        linkUrl: z.string().url().optional(),
        pollOptions: z.array(z.string().max(100)).max(4).optional(),
        pollDurationHours: z.number().int().min(1).max(168).default(72),
        visibility: z.enum(["PUBLIC", "CONNECTIONS"]).default("PUBLIC"),
        status: z.enum(["draft", "scheduled", "pending_approval"]).default("draft"),
        scheduledAt: z.string().datetime().optional(),
        topicId: z.number().int().positive().optional(),
        aiModelUsed: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();
      const result = await db.insert(posts).values({
        userId: input.userId,
        title: input.title,
        commentary: input.commentary,
        contentType: input.contentType,
        mediaUrls: input.mediaUrls ? JSON.stringify(input.mediaUrls) : undefined,
        linkUrl: input.linkUrl,
        pollOptions: input.pollOptions ? JSON.stringify(input.pollOptions) : undefined,
        pollDurationHours: input.pollDurationHours,
        visibility: input.visibility,
        status: input.status,
        scheduledAt: input.scheduledAt ? new Date(input.scheduledAt) : undefined,
        topicId: input.topicId,
        aiModelUsed: input.aiModelUsed,
      }).returning({ id: posts.id });

      const postId = result[0].id;

      // If scheduled, create a scheduled job
      if (input.status === "scheduled" && input.scheduledAt) {
        await scheduleJob(input.userId, "publish_post", { postId, userId: input.userId }, new Date(input.scheduledAt));
      }

      return { id: postId, success: true };
    }),

  update: publicQuery
    .input(
      z.object({
        id: z.number().int().positive(),
        userId: z.number().int().positive(),
        title: z.string().max(300).optional(),
        commentary: z.string().max(3000).optional(),
        contentType: z.enum(["text", "image", "multi_image", "video", "document", "link", "poll"]).optional(),
        mediaUrls: z.array(z.string().url()).optional(),
        linkUrl: z.string().url().optional(),
        pollOptions: z.array(z.string().max(100)).max(4).optional(),
        visibility: z.enum(["PUBLIC", "CONNECTIONS"]).optional(),
        status: z.enum(["draft", "scheduled", "pending_approval", "cancelled"]).optional(),
        scheduledAt: z.string().datetime().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();
      const { id, userId, ...updates } = input;

      const updateData: any = {};
      if (updates.title !== undefined) updateData.title = updates.title;
      if (updates.commentary !== undefined) updateData.commentary = updates.commentary;
      if (updates.contentType !== undefined) updateData.contentType = updates.contentType;
      if (updates.mediaUrls !== undefined) updateData.mediaUrls = JSON.stringify(updates.mediaUrls);
      if (updates.linkUrl !== undefined) updateData.linkUrl = updates.linkUrl;
      if (updates.pollOptions !== undefined) updateData.pollOptions = JSON.stringify(updates.pollOptions);
      if (updates.visibility !== undefined) updateData.visibility = updates.visibility;
      if (updates.status !== undefined) updateData.status = updates.status;
      if (updates.scheduledAt !== undefined) updateData.scheduledAt = new Date(updates.scheduledAt);
      updateData.updatedAt = new Date();

      await db.update(posts).set(updateData).where(and(eq(posts.id, id), eq(posts.userId, userId)));

      if (updates.status === "scheduled" && updates.scheduledAt) {
        await scheduleJob(userId, "publish_post", { postId: id, userId }, new Date(updates.scheduledAt));
      }

      return { success: true };
    }),

  delete: publicQuery
    .input(
      z.object({
        id: z.number().int().positive(),
        userId: z.number().int().positive(),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();
      await db
        .delete(posts)
        .where(and(eq(posts.id, input.id), eq(posts.userId, input.userId)));
      return { success: true };
    }),

  // ── AI Content Generation ──

  generateContent: publicQuery
    .input(
      z.object({
        userId: z.number().int().positive(),
        topic: z.string().min(1),
        contentType: z.enum(["text", "image", "multi_image", "video", "document", "link", "poll"]),
        tone: z.string().optional(),
        aiModel: z.enum(["gemini", "minimax"]).optional(),
        expertise: z.array(z.string()).optional(),
      })
    )
    .mutation(async ({ input }) => {
      const user = await getDb().query.users.findFirst({
        where: (u, { eq: e }) => e(u.id, input.userId),
      });

      const model = input.aiModel || (user?.preferredAiModel as any) || "gemini";
      const tone = input.tone || user?.toneOfVoice || "professional";
      const expertise = input.expertise || JSON.parse((user?.expertiseAreas as string) || "[]");

      // Generate content based on type
      const prompts: Record<string, string> = {
        text: `Write a LinkedIn post about "${input.topic}". Tone: ${tone}. 
Max 3000 characters. Hook in first 2 lines. Use line breaks. Include 3-5 hashtags. End with engagement question. 
Expertise areas: ${expertise.join(", ")}.`,
        image: `Write a LinkedIn post about "${input.topic}" with an image. Tone: ${tone}. 
Include an image generation prompt (DALL-E style) in a separate [IMAGE_PROMPT] section. 
Max 3000 characters. Expertise areas: ${expertise.join(", ")}.`,
        multi_image: `Write a LinkedIn carousel post about "${input.topic}". Tone: ${tone}. 
Include 4-6 image prompts in [IMAGE_PROMPT_1], [IMAGE_PROMPT_2] etc sections. 
Max 3000 characters. Expertise areas: ${expertise.join(", ")}.`,
        video: `Write a LinkedIn video post about "${input.topic}". Tone: ${tone}. 
Include a video script in [SCRIPT] section. Max 3000 characters. 
Expertise areas: ${expertise.join(", ")}.`,
        document: `Write a LinkedIn PDF carousel about "${input.topic}". Tone: ${tone}. 
Outline 10-15 slides with content per slide in [SLIDE_1], [SLIDE_2] etc sections. 
Expertise areas: ${expertise.join(", ")}.`,
        link: `Write LinkedIn commentary for a link share about "${input.topic}". Tone: ${tone}. 
Include the link URL placeholder [LINK_URL]. Max 3000 characters. 
Expertise areas: ${expertise.join(", ")}.`,
        poll: `Write a LinkedIn poll about "${input.topic}". Tone: ${tone}. 
Include a question and 2-4 options. Max 3000 characters. 
Expertise areas: ${expertise.join(", ")}.`,
      };

      const prompt = prompts[input.contentType] || prompts.text;

      const result = await aiRouter.generate(prompt, {
        model: model as any,
        complexity: "high",
        temperature: 0.8,
        maxTokens: 2000,
      });

      // Parse the result
      const generated = result.text;
      let imagePrompt: string | undefined;
      let videoScript: string | undefined;
      let slideOutlines: string[] = [];
      let parsedPollOptions: string[] = [];
      let linkUrl: string | undefined;

      if (input.contentType === "image" || input.contentType === "multi_image") {
        const match = generated.match(/\[IMAGE_PROMPT\](.*?)(?:\n|$)/s);
        if (match) imagePrompt = match[1].trim();
      }

      if (input.contentType === "video") {
        const match = generated.match(/\[SCRIPT\](.*?)(?:\n\n|$)/s);
        if (match) videoScript = match[1].trim();
      }

      if (input.contentType === "document") {
        const matches = generated.matchAll(/\[SLIDE_\d+\](.*?)(?=\[SLIDE_|$)/gs);
        for (const m of matches) {
          slideOutlines.push(m[1].trim());
        }
      }

      if (input.contentType === "poll") {
        const optionMatches = generated.matchAll(/(?:^|\n)(?:\d+\.\s*|[-*]\s*)(.+)/g);
        parsedPollOptions = Array.from(optionMatches).map((m) => m[1].trim()).slice(0, 4);
      }

      if (input.contentType === "link") {
        const match = generated.match(/\[LINK_URL\]\s*(\S+)/);
        if (match) linkUrl = match[1];
      }

      return {
        content: generated,
        modelUsed: result.modelUsed,
        imagePrompt,
        videoScript,
        slideOutlines,
        pollOptions: parsedPollOptions,
        linkUrl,
      };
    }),

  // ── Analytics ──

  stats: publicQuery
    .input(z.object({ userId: z.number().int().positive() }))
    .query(async ({ input }) => {
      const db = getDb();

      const allPosts = await db
        .select()
        .from(posts)
        .where(eq(posts.userId, input.userId));

      const published = allPosts.filter((p) => p.status === "published");
      const totalImpressions = published.reduce((sum, p) => sum + (p.impressions || 0), 0);
      const totalLikes = published.reduce((sum, p) => sum + (p.likes || 0), 0);
      const totalComments = published.reduce((sum, p) => sum + (p.comments || 0), 0);
      const totalShares = published.reduce((sum, p) => sum + (p.shares || 0), 0);

      return {
        totalPosts: allPosts.length,
        published: published.length,
        scheduled: allPosts.filter((p) => p.status === "scheduled").length,
        drafts: allPosts.filter((p) => p.status === "draft").length,
        failed: allPosts.filter((p) => p.status === "failed").length,
        totalImpressions,
        totalLikes,
        totalComments,
        totalShares,
        avgEngagement: published.length > 0
          ? ((totalLikes + totalComments + totalShares) / published.length).toFixed(1)
          : "0",
      };
    }),
});
