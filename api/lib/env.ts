
function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    // Only log in production; allow empty in dev to prevent crashes
    if (process.env.NODE_ENV === "production") {
      console.error(`[CRITICAL] Missing required environment variable: ${name}`);
    }
  }
  return value ?? "";
}

function optional(name: string, fallback = ""): string {
  return process.env[name] ?? fallback;
}

export const env = {
  // ── Core App ─────────────────────────────────
  /** Used as JWT signing secret for session tokens */
  appSecret: required("APP_SECRET"),
  /** Public app ID (used in OAuth flows) */
  appId: optional("APP_ID"),
  isProduction: process.env.NODE_ENV === "production",
  /** Full public URL of the deployed app (e.g. https://linkedpulse.vercel.app) */
  appUrl: optional("APP_URL", "http://localhost:3000"),

  // ── Database ─────────────────────────────────
  databaseUrl: required("DATABASE_URL"),
  /** Neon serverless pooler URL (if different from DATABASE_URL) */
  neonPoolerUrl: optional("DATABASE_URL_UNPOOLED"),

  // ── LinkedIn OAuth ────────────────────────────
  linkedinClientId: optional("LINKEDIN_CLIENT_ID"),
  linkedinClientSecret: optional("LINKEDIN_CLIENT_SECRET"),

  // ── AI APIs ──────────────────────────────────
  geminiApiKey: optional("GEMINI_API_KEY"),
  minimaxApiKey: optional("MINIMAX_API_KEY"),
  /** Defaults to global MiniMax endpoint */
  minimaxBaseUrl: optional("MINIMAX_BASE_URL", "https://api.minimax.io/v1"),
  /** Defaults to MiniMax-M2.7 */
  minimaxModel: optional("MINIMAX_MODEL", "MiniMax-M2.7"),

  // ── Cron ─────────────────────────────────────
  cronSecret: optional("CRON_SECRET"),
};
