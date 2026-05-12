# LinkedPulse AI

AI-Powered LinkedIn Engagement Platform — 100% compliant with LinkedIn's Official API.

## Overview

LinkedPulse is a production-ready LinkedIn AI Agent platform built with React + tRPC + Drizzle ORM + Hono + MySQL. It automates LinkedIn profile optimization, content research, creation, scheduling, publishing, and engagement using **only LinkedIn's official APIs**.

**Zero scraping. Zero browser automation. Zero ToS violations.**

## Features

### AI Agent Swarm (Gemini + MiniMax M2.7)
- **Topic Researcher** (Gemini) — Google Search Grounding for real-time industry trends
- **Content Planner** (MiniMax) — Interleaved Thinking for calendar optimization
- **Content Generator** (Gemini) — Multimodal: text, image, video, PDF carousel, poll, link
- **Engagement Agent** (MiniMax) — Compliant like/comment with human-like pacing
- **Profile Optimizer** (Gemini) — Headline, About section, SEO, skill gap analysis

### LinkedIn API Integration (Official Only)
- OAuth 2.0 authentication
- All supported post formats: Text, Image, Multi-Image, Video, PDF Carousel, Poll, Link
- Media upload pipeline (Images, Videos, Documents API)
- Compliant engagement: Like, Comment, Reply
- Token auto-refresh
- Rate limit tracking

### Scheduler (Vercel Cron Bypass)
- Single cron endpoint processes all jobs (bypasses Vercel's 2-cron limit)
- Job types: publish_post, engagement_action, token_refresh, topic_research, content_plan
- Exponential backoff retry
- Full audit trail

### Compliance Engine
- Daily action limits (configurable)
- Human-like delay injection
- Content moderation via AI
- Immutable audit logging
- LinkedIn ToS validation

### AI Model Switching
- Switch between **Gemini** (research + content) and **MiniMax** (planning + engagement)
- Automatic fallback on failure
- Cost-optimized routing

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 19, TypeScript, Tailwind CSS, shadcn/ui, react-router |
| Backend | Hono, tRPC 11, Drizzle ORM |
| Database | MySQL |
| AI | Google Gemini API, MiniMax M2.7 API |
| External | LinkedIn Official REST API v202604 |

## Environment Variables

```env
# Database
DATABASE_URL=mysql://user:pass@host:port/db

# LinkedIn API
LINKEDIN_CLIENT_ID=your_client_id
LINKEDIN_CLIENT_SECRET=your_client_secret

# AI APIs
GEMINI_API_KEY=your_gemini_key
MINIMAX_API_KEY=your_minimax_key
MINIMAX_BASE_URL=https://api.minimaxi.chat/v1
MINIMAX_MODEL=MiniMax-Text-01

# Cron Security
CRON_SECRET=random_string

# App URL
NEXT_PUBLIC_APP_URL=https://your-app.vercel.app
```

## Vercel Deployment

### 1. Create Vercel Project
```bash
vercel --prod
```

### 2. Configure Environment Variables
Add all environment variables in Vercel dashboard → Settings → Environment Variables.

### 3. Set Up Cron Job (Single)
In `vercel.json`:
```json
{
  "crons": [
    {
      "path": "/api/cron/tick?secret=YOUR_CRON_SECRET",
      "schedule": "*/5 * * * *"
    }
  ]
}
```

This single cron runs every 5 minutes and processes ALL pending jobs from the database queue.

### 4. LinkedIn Developer App Setup
1. Go to [developer.linkedin.com](https://developer.linkedin.com)
2. Create app linked to your Company Page
3. Enable products: "Sign In with LinkedIn", "Share on LinkedIn"
4. Add OAuth redirect: `https://your-app.vercel.app/api/auth/linkedin/callback`
5. Copy Client ID/Secret to env vars

### 5. Database
Set up MySQL database (e.g., PlanetScale, TiDB Cloud) and add `DATABASE_URL`.

## Vercel Cron Limit Bypass

Vercel Free Tier only supports 2 cron jobs. We bypass this by:
- Using **1 cron job** (`/api/cron/tick`) running every 5 minutes
- Storing all jobs in `scheduled_jobs` table with timestamps
- The tick endpoint queries pending jobs and executes them
- Supports: publish_post, engagement_action, topic_research, content_plan, token_refresh, profile_sync

## Database Schema

12 tables: `users`, `linkedin_tokens`, `posts`, `topics`, `scheduled_jobs`, `engagement_actions`, `templates`, `rate_limit_logs`, `audit_logs`, `profile_analyses`, `analytics_snapshots`, `migrations`

## API Routes (tRPC)

| Router | Endpoints |
|--------|----------|
| `auth` | OAuth login/logout/me |
| `linkedin` | Auth URL, token exchange, status, disconnect, refresh |
| `post` | CRUD, AI content generation, stats |
| `topic` | List, AI research, approve/reject, schedule |
| `engagement` | List, create, approve/reject, batch, stats |
| `profile` | Get, update, sync LinkedIn, AI analyze |
| `ai` | Generate text, generate image, search grounding, tool use, health |
| `cron` | Tick, jobs, schedule, status |
| `dashboard` | Overview, activity |

## Compliance Guardrails

1. Max 1-2 publishes/day, 30 likes/day, 15 comments/day
2. Human-like delays: 2-8s (publish), 5-15min (like), 10-30min (comment)
3. No connection requests, DMs, or scraping
4. All media through LinkedIn Assets API
5. Token bucket rate limiting
6. AI content moderation before publish
7. Immutable audit logs

## License

MIT
