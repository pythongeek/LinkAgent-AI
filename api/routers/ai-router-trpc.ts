import { z } from "zod";
import { createRouter, publicQuery } from "../middleware.js";
import { aiRouter, type AiModel } from "../services/ai-router.js";

export const aiTrpcRouter = createRouter({
  // ── Generate text ──

  generate: publicQuery
    .input(
      z.object({
        prompt: z.string().min(1),
        model: z.enum(["gemini", "minimax"]).optional(),
        complexity: z.enum(["low", "medium", "high"]).optional(),
        temperature: z.number().min(0).max(2).optional(),
        maxTokens: z.number().int().min(1).max(8192).optional(),
        systemPrompt: z.string().optional(),
        jsonOutput: z.boolean().default(false),
      })
    )
    .mutation(async ({ input }) => {
      const result = await aiRouter.generate(input.prompt, {
        model: (input.model || "gemini") as AiModel,
        complexity: input.complexity || "medium",
        temperature: input.temperature,
        maxTokens: input.maxTokens,
        systemPrompt: input.systemPrompt,
        jsonOutput: input.jsonOutput,
      });

      return result;
    }),

  // ── Generate image ──

  generateImage: publicQuery
    .input(
      z.object({
        prompt: z.string().min(1),
        width: z.number().int().optional(),
        height: z.number().int().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const result = await aiRouter.generateImage(input.prompt, {
        width: input.width,
        height: input.height,
      });

      return {
        imageData: result.imageData,
        mimeType: result.mimeType,
        // Return base64 image data
        url: `data:${result.mimeType};base64,${result.imageData}`,
      };
    }),

  // ── Search grounding ──

  searchGrounding: publicQuery
    .input(
      z.object({
        query: z.string().min(1),
      })
    )
    .mutation(async ({ input }) => {
      const result = await aiRouter.searchGrounding(input.query);

      return {
        answer: result.answer,
        sources: result.sources,
      };
    }),

  // ── Tool use (MiniMax) ──

  toolUse: publicQuery
    .input(
      z.object({
        prompt: z.string().min(1),
        tools: z.array(z.any()),
        systemPrompt: z.string().optional(),
        temperature: z.number().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const result = await aiRouter.generateWithTools(
        input.prompt,
        input.tools,
        {
          systemPrompt: input.systemPrompt,
          temperature: input.temperature,
        }
      );

      return result;
    }),

  // ── Health check ──

  health: publicQuery.query(async () => {
    return aiRouter.healthCheck();
  }),
});
