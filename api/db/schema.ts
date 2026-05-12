import {
  pgTable,
  serial,
  varchar,
  text,
  timestamp,
  integer,
  bigint,
  boolean,
  decimal,
  pgEnum,
} from "drizzle-orm/pg-core";

/* ───────────────────────────────
   Enums
   ─────────────────────────────── */
export const roleEnum = pgEnum("role", ["user", "admin"]);
export const aiModelEnum = pgEnum("preferred_ai_model", ["gemini", "minimax"]);
export const postStatusEnum = pgEnum("post_status", [
  "draft",
  "scheduled",
  "pending_approval",
  "publishing",
  "published",
  "failed",
  "cancelled",
]);
export const contentTypeEnum = pgEnum("content_type", [
  "text",
  "image",
  "multi_image",
  "video",
  "document",
  "link",
  "poll",
]);
export const visibilityEnum = pgEnum("visibility", ["PUBLIC", "CONNECTIONS"]);
export const moderationStatusEnum = pgEnum("moderation_status", ["pending", "approved", "flagged"]);
export const topicStatusEnum = pgEnum("topic_status", ["new", "approved", "rejected", "used", "expired"]);
export const recommendedFormatEnum = pgEnum("recommended_format", [
  "text",
  "image",
  "multi_image",
  "video",
  "document",
  "link",
  "poll",
]);
export const jobTypeEnum = pgEnum("job_type", [
  "publish_post",
  "engagement_action",
  "token_refresh",
  "analytics_sync",
  "topic_research",
  "content_plan",
  "profile_sync",
]);
export const jobStatusEnum = pgEnum("job_status", ["pending", "processing", "completed", "failed", "retrying"]);
export const actionTypeEnum = pgEnum("action_type", ["like", "comment", "reply", "share"]);
export const engagementStatusEnum = pgEnum("engagement_status", [
  "pending",
  "approved",
  "completed",
  "failed",
  "rejected",
]);
export const templateContentTypeEnum = pgEnum("template_content_type", [
  "text",
  "image",
  "multi_image",
  "video",
  "document",
  "link",
  "poll",
]);

/* ───────────────────────────────
   Core Users Table
   ─────────────────────────────── */
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  unionId: varchar("union_id", { length: 255 }).notNull().unique(),
  name: varchar("name", { length: 255 }),
  email: varchar("email", { length: 320 }),
  avatar: text("avatar"),
  role: roleEnum("role").default("user").notNull(),
  // LinkedIn profile
  headline: varchar("headline", { length: 300 }),
  about: text("about"),
  industry: varchar("industry", { length: 100 }),
  location: varchar("location", { length: 100 }),
  profileUrl: varchar("profile_url", { length: 500 }),
  expertiseAreas: text("expertise_areas"), // JSON array
  targetAudience: varchar("target_audience", { length: 300 }),
  toneOfVoice: varchar("tone_of_voice", { length: 50 }).default("professional"),
  timezone: varchar("timezone", { length: 50 }).default("UTC"),
  // Safety thresholds
  maxPostsPerWeek: integer("max_posts_per_week").default(3),
  maxEngagementPerDay: integer("max_engagement_per_day").default(30),
  maxCommentsPerDay: integer("max_comments_per_day").default(15),
  // AI Model preference
  preferredAiModel: aiModelEnum("preferred_ai_model").default("gemini"),
  // Engagement config
  engagementEnabled: boolean("engagement_enabled").default(false),
  autoScheduleEnabled: boolean("auto_schedule_enabled").default(false),
  approvalRequired: boolean("approval_required").default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
  lastSignInAt: timestamp("last_sign_in_at", { withTimezone: true }).defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/* ───────────────────────────────
   LinkedIn OAuth Tokens
   ─────────────────────────────── */
export const linkedInTokens = pgTable("linkedin_tokens", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  accessToken: text("access_token").notNull(),
  refreshToken: text("refresh_token"),
  tokenExpiresAt: timestamp("token_expires_at", { withTimezone: true }),
  memberUrn: varchar("member_urn", { length: 255 }),
  organizationUrns: text("organization_urns"), // JSON array
  scope: varchar("scope", { length: 500 }),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
});

export type LinkedInToken = typeof linkedInTokens.$inferSelect;

/* ───────────────────────────────
   Posts / Content Calendar
   ─────────────────────────────── */
export const posts = pgTable("posts", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  status: postStatusEnum("status").default("draft"),
  contentType: contentTypeEnum("content_type").default("text"),
  title: varchar("title", { length: 300 }),
  commentary: text("commentary"),
  mediaUrls: text("media_urls"), // JSON array of URLs
  mediaAssetUrns: text("media_asset_urns"), // LinkedIn asset URNs
  linkUrl: varchar("link_url", { length: 1000 }),
  pollOptions: text("poll_options"), // JSON array
  pollDurationHours: integer("poll_duration_hours").default(72),
  visibility: visibilityEnum("visibility").default("PUBLIC"),
  // Scheduling
  scheduledAt: timestamp("scheduled_at", { withTimezone: true }),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  // LinkedIn response
  linkedinPostUrn: varchar("linkedin_post_urn", { length: 255 }),
  linkedinPostUrl: varchar("linkedin_post_url", { length: 500 }),
  // Analytics
  impressions: integer("impressions").default(0),
  likes: integer("likes").default(0),
  comments: integer("comments").default(0),
  shares: integer("shares").default(0),
  engagementScore: integer("engagement_score").default(0),
  // AI metadata
  createdByAgent: varchar("created_by_agent", { length: 50 }),
  aiModelUsed: varchar("ai_model_used", { length: 50 }),
  aiPrompts: text("ai_prompts"), // JSON
  topicId: integer("topic_id"),
  // Content moderation
  moderationStatus: moderationStatusEnum("moderation_status").default("pending"),
  moderationReason: varchar("moderation_reason", { length: 500 }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
});

export type Post = typeof posts.$inferSelect;

/* ───────────────────────────────
   Topics (AI Research Results)
   ─────────────────────────────── */
export const topics = pgTable("topics", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  title: varchar("title", { length: 500 }).notNull(),
  description: text("description"),
  // Scoring
  trendScore: integer("trend_score").default(50), // 1-100
  engagementPrediction: integer("engagement_prediction").default(50),
  relevanceScore: integer("relevance_score").default(50),
  // Content planning
  contentAngle: text("content_angle"),
  recommendedFormat: recommendedFormatEnum("recommended_format").default("text"),
  hashtags: text("hashtags"), // JSON array
  sources: text("sources"), // JSON array of URLs
  keywords: text("keywords"), // JSON array
  // Status
  status: topicStatusEnum("status").default("new"),
  // Scheduling
  scheduledFor: timestamp("scheduled_for", { withTimezone: true }),
  usedInPostId: integer("used_in_post_id"),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  // AI metadata
  researchQuery: text("research_query"),
  aiModelUsed: varchar("ai_model_used", { length: 50 }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
});

export type Topic = typeof topics.$inferSelect;

/* ───────────────────────────────
   Scheduled Jobs (Cron Bypass)
   ─────────────────────────────── */
export const scheduledJobs = pgTable("scheduled_jobs", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  jobType: jobTypeEnum("job_type").notNull(),
  payload: text("payload"), // JSON
  status: jobStatusEnum("status").default("pending"),
  scheduledFor: timestamp("scheduled_for", { withTimezone: true }).notNull(),
  processedAt: timestamp("processed_at", { withTimezone: true }),
  errorMessage: text("error_message"),
  retryCount: integer("retry_count").default(0),
  maxRetries: integer("max_retries").default(3),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export type ScheduledJob = typeof scheduledJobs.$inferSelect;

/* ───────────────────────────────
   Engagement Actions (Audit Trail)
   ─────────────────────────────── */
export const engagementActions = pgTable("engagement_actions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  actionType: actionTypeEnum("action_type").notNull(),
  targetPostUrn: varchar("target_post_urn", { length: 255 }),
  targetPostUrl: varchar("target_post_url", { length: 500 }),
  targetCommentUrn: varchar("target_comment_urn", { length: 255 }),
  content: text("content"), // comment text
  status: engagementStatusEnum("status").default("pending"),
  relevanceScore: integer("relevance_score").default(0),
  executedAt: timestamp("executed_at", { withTimezone: true }),
  linkedinResponse: text("linkedin_response"), // JSON
  // AI metadata
  aiGenerated: boolean("ai_generated").default(true),
  aiModelUsed: varchar("ai_model_used", { length: 50 }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export type EngagementAction = typeof engagementActions.$inferSelect;

/* ───────────────────────────────
   Content Templates
   ─────────────────────────────── */
export const templates = pgTable("templates", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  contentType: templateContentTypeEnum("content_type").default("text"),
  templateBody: text("template_body"),
  variables: text("variables"), // JSON schema
  usageCount: integer("usage_count").default(0),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
});

export type Template = typeof templates.$inferSelect;

/* ───────────────────────────────
   Rate Limit Tracking
   ─────────────────────────────── */
export const rateLimitLogs = pgTable("rate_limit_logs", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  apiEndpoint: varchar("api_endpoint", { length: 255 }),
  actionType: varchar("action_type", { length: 50 }),
  requestsCount: integer("requests_count").default(1),
  windowStart: timestamp("window_start", { withTimezone: true }),
  windowEnd: timestamp("window_end", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export type RateLimitLog = typeof rateLimitLogs.$inferSelect;

/* ───────────────────────────────
   Audit Logs (Immutable)
   ─────────────────────────────── */
export const auditLogs = pgTable("audit_logs", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  action: varchar("action", { length: 100 }).notNull(),
  entityType: varchar("entity_type", { length: 50 }), // post, topic, engagement, etc.
  entityId: integer("entity_id"),
  details: text("details"), // JSON
  ipAddress: varchar("ip_address", { length: 45 }),
  userAgent: varchar("user_agent", { length: 500 }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export type AuditLog = typeof auditLogs.$inferSelect;

/* ───────────────────────────────
   Profile Analysis Cache
   ─────────────────────────────── */
export const profileAnalyses = pgTable("profile_analyses", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().unique(),
  headlineSuggestions: text("headline_suggestions"), // JSON
  aboutSuggestions: text("about_suggestions"), // JSON
  skillGaps: text("skill_gaps"), // JSON
  seoKeywords: text("seo_keywords"), // JSON
  contentStrategy: text("content_strategy"), // JSON
  industryTrends: text("industry_trends"), // JSON
  competitorInsights: text("competitor_insights"), // JSON
  aiModelUsed: varchar("ai_model_used", { length: 50 }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
});

export type ProfileAnalysis = typeof profileAnalyses.$inferSelect;

/* ───────────────────────────────
   Analytics Daily Snapshots
   ─────────────────────────────── */
export const analyticsSnapshots = pgTable("analytics_snapshots", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  date: varchar("date", { length: 10 }).notNull(), // YYYY-MM-DD
  totalPosts: integer("total_posts").default(0),
  totalLikes: integer("total_likes").default(0),
  totalComments: integer("total_comments").default(0),
  totalShares: integer("total_shares").default(0),
  totalImpressions: integer("total_impressions").default(0),
  engagementRate: decimal("engagement_rate", { precision: 5, scale: 2 }).default("0.00"),
  followersGained: integer("followers_gained").default(0),
  profileViews: integer("profile_views").default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export type AnalyticsSnapshot = typeof analyticsSnapshots.$inferSelect;
