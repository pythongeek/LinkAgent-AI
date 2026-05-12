import { z } from "zod";
import { createRouter, publicQuery } from "../middleware.js";
import { getDb } from "../queries/connection.js";
import { users, profileAnalyses } from "../db/schema.js";
import { eq } from "drizzle-orm";
import { aiRouter } from "../services/ai-router.js";
import { getProfile } from "../services/linkedin-api.js";

export const profileRouter = createRouter({
  // ── Get user profile ──

  get: publicQuery
    .input(z.object({ userId: z.number().int().positive() }))
    .query(async ({ input }) => {
      const db = getDb();
      const user = await db.query.users.findFirst({
        where: (u, { eq: e }) => e(u.id, input.userId),
      });

      if (!user) return null;

      // Get analysis
      const analysis = await db.query.profileAnalyses.findFirst({
        where: (a, { eq: e }) => e(a.userId, input.userId),
      });

      return { ...user, analysis };
    }),

  // ── Update profile settings ──

  update: publicQuery
    .input(
      z.object({
        userId: z.number().int().positive(),
        expertiseAreas: z.array(z.string()).optional(),
        targetAudience: z.string().optional(),
        toneOfVoice: z.string().optional(),
        timezone: z.string().optional(),
        maxPostsPerWeek: z.number().int().min(1).max(14).optional(),
        maxEngagementPerDay: z.number().int().min(0).max(100).optional(),
        maxCommentsPerDay: z.number().int().min(0).max(50).optional(),
        preferredAiModel: z.enum(["gemini", "minimax"]).optional(),
        engagementEnabled: z.boolean().optional(),
        autoScheduleEnabled: z.boolean().optional(),
        approvalRequired: z.boolean().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();
      const { userId, ...updates } = input;

      const updateData: any = {};
      if (updates.expertiseAreas !== undefined) updateData.expertiseAreas = JSON.stringify(updates.expertiseAreas);
      if (updates.targetAudience !== undefined) updateData.targetAudience = updates.targetAudience;
      if (updates.toneOfVoice !== undefined) updateData.toneOfVoice = updates.toneOfVoice;
      if (updates.timezone !== undefined) updateData.timezone = updates.timezone;
      if (updates.maxPostsPerWeek !== undefined) updateData.maxPostsPerWeek = updates.maxPostsPerWeek;
      if (updates.maxEngagementPerDay !== undefined) updateData.maxEngagementPerDay = updates.maxEngagementPerDay;
      if (updates.maxCommentsPerDay !== undefined) updateData.maxCommentsPerDay = updates.maxCommentsPerDay;
      if (updates.preferredAiModel !== undefined) updateData.preferredAiModel = updates.preferredAiModel;
      if (updates.engagementEnabled !== undefined) updateData.engagementEnabled = updates.engagementEnabled;
      if (updates.autoScheduleEnabled !== undefined) updateData.autoScheduleEnabled = updates.autoScheduleEnabled;
      if (updates.approvalRequired !== undefined) updateData.approvalRequired = updates.approvalRequired;

      await db.update(users).set(updateData).where(eq(users.id, userId));
      return { success: true };
    }),

  // ── Sync LinkedIn profile ──

  syncLinkedIn: publicQuery
    .input(z.object({ userId: z.number().int().positive() }))
    .mutation(async ({ input }) => {
      const db = getDb();
      const token = await db.query.linkedInTokens.findFirst({
        where: (t, { and: a, eq: e }) =>
          a(e(t.userId, input.userId), e(t.isActive, true)),
      });

      if (!token?.accessToken) {
        return { success: false, error: "No LinkedIn token" };
      }

      try {
        const profile = await getProfile(token.accessToken) as any;

        await db
          .update(users)
          .set({
            name: `${profile.localizedFirstName || ""} ${
              profile.localizedLastName || ""
            }`.trim() || undefined,
            headline: profile.headline,
            avatar: profile.profilePicture?.["displayImage~"]?.elements?.[0]?.identifiers?.[0]?.identifier,
          })
          .where(eq(users.id, input.userId));

        return { success: true, profile };
      } catch (error: any) {
        return { success: false, error: error.message };
      }
    }),

  // ── AI Profile Optimization ──

  analyze: publicQuery
    .input(
      z.object({
        userId: z.number().int().positive(),
        aiModel: z.enum(["gemini", "minimax"]).optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();
      const user = await db.query.users.findFirst({
        where: (u, { eq: e }) => e(u.id, input.userId),
      });

      if (!user) return { error: "User not found" };

      const model = input.aiModel || (user.preferredAiModel as any) || "gemini";
      const expertise = JSON.parse((user.expertiseAreas as string) || "[]");

      // Generate optimization suggestions
      const prompt = `Analyze this LinkedIn profile and provide optimization suggestions.

Current Profile:
- Headline: ${user.headline || "(empty)"}
- About: ${user.about?.slice(0, 500) || "(empty)"}
- Industry: ${user.industry || "(not set)"}
- Expertise: ${expertise.join(", ")}
- Target Audience: ${user.targetAudience || "(not set)"}

Return JSON with:
{
  "headline_suggestions": ["option 1", "option 2", "option 3"],
  "about_suggestions": ["rewritten about section"],
  "skill_gaps": ["skill 1", "skill 2"],
  "seo_keywords": ["keyword 1", "keyword 2"],
  "content_strategy": ["strategy 1", "strategy 2"],
  "industry_trends": ["trend 1", "trend 2"]
}`;

      const result = await aiRouter.generate(prompt, {
        model: model as any,
        complexity: "high",
        temperature: 0.7,
        jsonOutput: true,
        maxTokens: 2000,
      });

      let analysis: any = {};
      try {
        const jsonMatch = result.text.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          analysis = JSON.parse(jsonMatch[0]);
        }
      } catch {
        // If JSON parsing fails, store raw text
        analysis = { raw: result.text };
      }

      // Upsert analysis
      const existing = await db.query.profileAnalyses.findFirst({
        where: (a, { eq: e }) => e(a.userId, input.userId),
      });

      const analysisData = {
        userId: input.userId,
        headlineSuggestions: JSON.stringify(analysis.headline_suggestions || []),
        aboutSuggestions: JSON.stringify(analysis.about_suggestions || []),
        skillGaps: JSON.stringify(analysis.skill_gaps || []),
        seoKeywords: JSON.stringify(analysis.seo_keywords || []),
        contentStrategy: JSON.stringify(analysis.content_strategy || []),
        industryTrends: JSON.stringify(analysis.industry_trends || []),
        aiModelUsed: result.modelUsed,
      };

      if (existing) {
        await db
          .update(profileAnalyses)
          .set(analysisData)
          .where(eq(profileAnalyses.id, existing.id));
      } else {
        await db.insert(profileAnalyses).values(analysisData);
      }

      return {
        analysis,
        modelUsed: result.modelUsed,
      };
    }),
});
