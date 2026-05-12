CREATE TYPE "public"."action_type" AS ENUM('like', 'comment', 'reply', 'share');--> statement-breakpoint
CREATE TYPE "public"."preferred_ai_model" AS ENUM('gemini', 'minimax');--> statement-breakpoint
CREATE TYPE "public"."content_type" AS ENUM('text', 'image', 'multi_image', 'video', 'document', 'link', 'poll');--> statement-breakpoint
CREATE TYPE "public"."engagement_status" AS ENUM('pending', 'approved', 'completed', 'failed', 'rejected');--> statement-breakpoint
CREATE TYPE "public"."job_status" AS ENUM('pending', 'processing', 'completed', 'failed', 'retrying');--> statement-breakpoint
CREATE TYPE "public"."job_type" AS ENUM('publish_post', 'engagement_action', 'token_refresh', 'analytics_sync', 'topic_research', 'content_plan', 'profile_sync');--> statement-breakpoint
CREATE TYPE "public"."moderation_status" AS ENUM('pending', 'approved', 'flagged');--> statement-breakpoint
CREATE TYPE "public"."post_status" AS ENUM('draft', 'scheduled', 'pending_approval', 'publishing', 'published', 'failed', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."recommended_format" AS ENUM('text', 'image', 'multi_image', 'video', 'document', 'link', 'poll');--> statement-breakpoint
CREATE TYPE "public"."role" AS ENUM('user', 'admin');--> statement-breakpoint
CREATE TYPE "public"."template_content_type" AS ENUM('text', 'image', 'multi_image', 'video', 'document', 'link', 'poll');--> statement-breakpoint
CREATE TYPE "public"."topic_status" AS ENUM('new', 'approved', 'rejected', 'used', 'expired');--> statement-breakpoint
CREATE TYPE "public"."visibility" AS ENUM('PUBLIC', 'CONNECTIONS');--> statement-breakpoint
CREATE TABLE "analytics_snapshots" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"date" varchar(10) NOT NULL,
	"total_posts" integer DEFAULT 0,
	"total_likes" integer DEFAULT 0,
	"total_comments" integer DEFAULT 0,
	"total_shares" integer DEFAULT 0,
	"total_impressions" integer DEFAULT 0,
	"engagement_rate" numeric(5, 2) DEFAULT '0.00',
	"followers_gained" integer DEFAULT 0,
	"profile_views" integer DEFAULT 0,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "audit_logs" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"action" varchar(100) NOT NULL,
	"entity_type" varchar(50),
	"entity_id" integer,
	"details" text,
	"ip_address" varchar(45),
	"user_agent" varchar(500),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "engagement_actions" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"action_type" "action_type" NOT NULL,
	"target_post_urn" varchar(255),
	"target_post_url" varchar(500),
	"target_comment_urn" varchar(255),
	"content" text,
	"status" "engagement_status" DEFAULT 'pending',
	"relevance_score" integer DEFAULT 0,
	"executed_at" timestamp with time zone,
	"linkedin_response" text,
	"ai_generated" boolean DEFAULT true,
	"ai_model_used" varchar(50),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "linkedin_tokens" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"access_token" text NOT NULL,
	"refresh_token" text,
	"token_expires_at" timestamp with time zone,
	"member_urn" varchar(255),
	"organization_urns" text,
	"scope" varchar(500),
	"is_active" boolean DEFAULT true,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "posts" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"status" "post_status" DEFAULT 'draft',
	"content_type" "content_type" DEFAULT 'text',
	"title" varchar(300),
	"commentary" text,
	"media_urls" text,
	"media_asset_urns" text,
	"link_url" varchar(1000),
	"poll_options" text,
	"poll_duration_hours" integer DEFAULT 72,
	"visibility" "visibility" DEFAULT 'PUBLIC',
	"scheduled_at" timestamp with time zone,
	"published_at" timestamp with time zone,
	"linkedin_post_urn" varchar(255),
	"linkedin_post_url" varchar(500),
	"impressions" integer DEFAULT 0,
	"likes" integer DEFAULT 0,
	"comments" integer DEFAULT 0,
	"shares" integer DEFAULT 0,
	"engagement_score" integer DEFAULT 0,
	"created_by_agent" varchar(50),
	"ai_model_used" varchar(50),
	"ai_prompts" text,
	"topic_id" integer,
	"moderation_status" "moderation_status" DEFAULT 'pending',
	"moderation_reason" varchar(500),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "profile_analyses" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"headline_suggestions" text,
	"about_suggestions" text,
	"skill_gaps" text,
	"seo_keywords" text,
	"content_strategy" text,
	"industry_trends" text,
	"competitor_insights" text,
	"ai_model_used" varchar(50),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "profile_analyses_user_id_unique" UNIQUE("user_id")
);
--> statement-breakpoint
CREATE TABLE "rate_limit_logs" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"api_endpoint" varchar(255),
	"action_type" varchar(50),
	"requests_count" integer DEFAULT 1,
	"window_start" timestamp with time zone,
	"window_end" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "scheduled_jobs" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"job_type" "job_type" NOT NULL,
	"payload" text,
	"status" "job_status" DEFAULT 'pending',
	"scheduled_for" timestamp with time zone NOT NULL,
	"processed_at" timestamp with time zone,
	"error_message" text,
	"retry_count" integer DEFAULT 0,
	"max_retries" integer DEFAULT 3,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "templates" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"name" varchar(255) NOT NULL,
	"content_type" "template_content_type" DEFAULT 'text',
	"template_body" text,
	"variables" text,
	"usage_count" integer DEFAULT 0,
	"is_active" boolean DEFAULT true,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "topics" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"title" varchar(500) NOT NULL,
	"description" text,
	"trend_score" integer DEFAULT 50,
	"engagement_prediction" integer DEFAULT 50,
	"relevance_score" integer DEFAULT 50,
	"content_angle" text,
	"recommended_format" "recommended_format" DEFAULT 'text',
	"hashtags" text,
	"sources" text,
	"keywords" text,
	"status" "topic_status" DEFAULT 'new',
	"scheduled_for" timestamp with time zone,
	"used_in_post_id" integer,
	"expires_at" timestamp with time zone,
	"research_query" text,
	"ai_model_used" varchar(50),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" serial PRIMARY KEY NOT NULL,
	"union_id" varchar(255) NOT NULL,
	"name" varchar(255),
	"email" varchar(320),
	"avatar" text,
	"role" "role" DEFAULT 'user' NOT NULL,
	"headline" varchar(300),
	"about" text,
	"industry" varchar(100),
	"location" varchar(100),
	"profile_url" varchar(500),
	"expertise_areas" text,
	"target_audience" varchar(300),
	"tone_of_voice" varchar(50) DEFAULT 'professional',
	"timezone" varchar(50) DEFAULT 'UTC',
	"max_posts_per_week" integer DEFAULT 3,
	"max_engagement_per_day" integer DEFAULT 30,
	"max_comments_per_day" integer DEFAULT 15,
	"preferred_ai_model" "preferred_ai_model" DEFAULT 'gemini',
	"engagement_enabled" boolean DEFAULT false,
	"auto_schedule_enabled" boolean DEFAULT false,
	"approval_required" boolean DEFAULT true,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_sign_in_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_union_id_unique" UNIQUE("union_id")
);
