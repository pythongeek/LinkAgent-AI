/**
 * AI Model Router
 * Switches between Gemini and MiniMax based on task complexity and user preference.
 * Provides unified interface for all AI operations.
 */

import { GoogleGenAI } from "@google/genai";

// ── Model Configuration ──────────────────────

export type AiModel = "gemini" | "minimax";
export type TaskComplexity = "low" | "medium" | "high";

interface GenerateOptions {
  model?: AiModel;
  temperature?: number;
  maxTokens?: number;
  systemPrompt?: string;
  jsonOutput?: boolean;
  imageInput?: string; // base64 image
}

interface GenerateResult {
  text: string;
  modelUsed: string;
  usage?: { promptTokens?: number; completionTokens?: number };
}

// ── Gemini Service ───────────────────────────

class GeminiService {
  private client: GoogleGenAI;

  constructor() {
    this.client = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });
  }

  async generate(prompt: string, opts: GenerateOptions = {}): Promise<GenerateResult> {
    const modelName = opts.maxTokens && opts.maxTokens > 8192 ? "gemini-2.0-flash-thinking-exp" : "gemini-2.0-flash-exp";
    
    const config: any = {
      temperature: opts.temperature ?? 0.7,
      maxOutputTokens: opts.maxTokens ?? 8192,
      responseMimeType: opts.jsonOutput ? "application/json" : "text/plain",
    };

    const contents: any[] = [];
    
    if (opts.systemPrompt) {
      contents.push({ role: "user", parts: [{ text: `[System] ${opts.systemPrompt}` }] });
      contents.push({ role: "model", parts: [{ text: "Understood." }] });
    }

    const userParts: any[] = [{ text: prompt }];
    if (opts.imageInput) {
      const base64Data = opts.imageInput.replace(/^data:image\/\w+;base64,/, "");
      userParts.push({
        inlineData: {
          mimeType: "image/png",
          data: base64Data,
        },
      });
    }
    contents.push({ role: "user", parts: userParts });

    const response = await this.client.models.generateContent({
      model: modelName,
      contents,
      config,
    });

    return {
      text: response.text || "",
      modelUsed: modelName,
      usage: {
        promptTokens: response.usageMetadata?.promptTokenCount ?? undefined,
        completionTokens: response.usageMetadata?.candidatesTokenCount ?? undefined,
      },
    };
  }

  /**
   * Generate an image using Gemini's image generation capability
   */
  async generateImage(prompt: string, _opts: { width?: number; height?: number } = {}): Promise<{
    imageData: string; // base64
    mimeType: string;
  }> {
    const response = await this.client.models.generateContent({
      model: "gemini-2.0-flash-exp-image-generation",
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: {
        temperature: 1.0,
        responseModalities: ["image", "text"],
      },
    });

    const candidate = response.candidates?.[0];
    const imagePart = candidate?.content?.parts?.find((p: any) => p.inlineData);
    
    if (!imagePart?.inlineData) {
      throw new Error("No image generated");
    }

    return {
      imageData: imagePart.inlineData.data as string,
      mimeType: imagePart.inlineData.mimeType as string,
    };
  }

  /**
   * Search grounding - use Gemini with Google Search
   */
  async searchGrounding(query: string): Promise<{
    answer: string;
    sources: Array<{ title: string; url: string }>;
  }> {
    const response = await this.client.models.generateContent({
      model: "gemini-2.0-flash",
      contents: [{ role: "user", parts: [{ text: query }] }],
      config: {
        temperature: 0.3,
        tools: [{ googleSearch: {} }],
      },
    });

    const grounding = (response as any).candidates?.[0]?.groundingMetadata;
    const sources = grounding?.groundingChunks?.map((chunk: any) => ({
      title: chunk.web?.title || "Unknown",
      url: chunk.web?.uri || "",
    })) || [];

    return {
      answer: response.text || "",
      sources,
    };
  }
}

// ── MiniMax Service (OpenAI-compatible) ───────
// Uses the global MiniMax endpoint (api.minimax.io) with model MiniMax-M2.7

class MiniMaxService {
  private apiKey: string;
  private baseUrl: string;

  constructor() {
    this.apiKey = process.env.MINIMAX_API_KEY || "";
    // Global endpoint — do NOT use api.minimaxi.com (China-only)
    this.baseUrl = process.env.MINIMAX_BASE_URL || "https://api.minimax.io/v1";
  }

  async generate(prompt: string, opts: GenerateOptions = {}): Promise<GenerateResult> {
    const messages: any[] = [];
    if (opts.systemPrompt) {
      messages.push({ role: "system", content: opts.systemPrompt });
    }
    messages.push({ role: "user", content: prompt });

    const body: any = {
      model: process.env.MINIMAX_MODEL || "MiniMax-M2.7",
      messages,
      temperature: opts.temperature ?? 0.7,
      max_tokens: opts.maxTokens ?? 8192,
    };

    if (opts.jsonOutput) {
      body.response_format = { type: "json_object" };
    }

    const res = await fetch(`${this.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`MiniMax error: ${res.status} ${errText}`);
    }

    const data = await res.json() as any;
    const choice = data.choices?.[0];
    
    return {
      text: choice?.message?.content || "",
      modelUsed: data.model || "MiniMax-M2.7",
      usage: data.usage,
    };
  }

  /**
   * Tool Use with MiniMax
   */
  async generateWithTools(
    prompt: string,
    tools: any[],
    opts: { systemPrompt?: string; temperature?: number } = {}
  ): Promise<{
    text: string;
    toolCalls?: any[];
    modelUsed: string;
  }> {
    const messages: any[] = [];
    if (opts.systemPrompt) {
      messages.push({ role: "system", content: opts.systemPrompt });
    }
    messages.push({ role: "user", content: prompt });

    const res = await fetch(`${this.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.MINIMAX_MODEL || "MiniMax-M2.7",
        messages,
        tools,
        tool_choice: "auto",
        temperature: opts.temperature ?? 0.2,
        max_tokens: 4096,
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`MiniMax tool error: ${res.status} ${errText}`);
    }

    const data = await res.json() as any;
    const choice = data.choices?.[0];
    
    return {
      text: choice?.message?.content || "",
      toolCalls: choice?.message?.tool_calls,
      modelUsed: data.model || "MiniMax-M2.7",
    };
  }
}

// ── AI Router ────────────────────────────────

class AIRouter {
  private gemini: GeminiService;
  private minimax: MiniMaxService;

  constructor() {
    this.gemini = new GeminiService();
    this.minimax = new MiniMaxService();
  }

  /**
   * Generate text with automatic model selection or override
   */
  async generate(
    prompt: string,
    opts: GenerateOptions & { userPreferredModel?: AiModel; complexity?: TaskComplexity } = {}
  ): Promise<GenerateResult> {
    const model = this.selectModel(opts.userPreferredModel, opts.complexity);
    
    try {
      if (model === "gemini") {
        return await this.gemini.generate(prompt, opts);
      } else {
        return await this.minimax.generate(prompt, opts);
      }
    } catch (error: any) {
      // Fallback to the other model
      console.error(`AI error with ${model}:`, error.message);
      const fallback = model === "gemini" ? "minimax" : "gemini";
      if (fallback === "gemini") {
        return await this.gemini.generate(prompt, opts);
      } else {
        return await this.minimax.generate(prompt, opts);
      }
    }
  }

  /**
   * Generate an image (always uses Gemini)
   */
  async generateImage(prompt: string, opts: { width?: number; height?: number } = {}) {
    return this.gemini.generateImage(prompt, opts);
  }

  /**
   * Search grounding (always uses Gemini)
   */
  async searchGrounding(query: string) {
    return this.gemini.searchGrounding(query);
  }

  /**
   * Tool use (always uses MiniMax for tool calling)
   */
  async generateWithTools(
    prompt: string,
    tools: any[],
    opts: { systemPrompt?: string; temperature?: number } = {}
  ) {
    return this.minimax.generateWithTools(prompt, tools, opts);
  }

  /**
   * Select model based on preference, complexity, and availability
   */
  private selectModel(
    preferred?: AiModel,
    complexity?: TaskComplexity
  ): AiModel {
    // Use preference if available
    if (preferred) return preferred;

    // Auto-select by complexity
    if (complexity === "high") return "gemini"; // Multimodal, long context
    if (complexity === "medium") return "minimax"; // Cost-effective for agents
    return "gemini"; // Default
  }

  /**
   * Check health of both services
   */
  async healthCheck(): Promise<Record<AiModel, boolean>> {
    const results = {} as Record<AiModel, boolean>;

    try {
      await this.gemini.generate("Hi", { maxTokens: 10 });
      results.gemini = true;
    } catch {
      results.gemini = false;
    }

    try {
      await this.minimax.generate("Hi", { maxTokens: 10 });
      results.minimax = true;
    } catch {
      results.minimax = false;
    }

    return results;
  }
}

// Singleton instance
export const aiRouter = new AIRouter();
