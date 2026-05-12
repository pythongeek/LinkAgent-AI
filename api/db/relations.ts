import { relations } from "drizzle-orm";
import {
  users,
  linkedInTokens,
  posts,
  topics,
  scheduledJobs,
  engagementActions,
  templates,
  profileAnalyses,
  analyticsSnapshots,
} from "./schema.js";

export const usersRelations = relations(users, ({ one, many }) => ({
  linkedInTokens: many(linkedInTokens),
  posts: many(posts),
  topics: many(topics),
  scheduledJobs: many(scheduledJobs),
  engagementActions: many(engagementActions),
  templates: many(templates),
  profileAnalysis: one(profileAnalyses, {
    fields: [users.id],
    references: [profileAnalyses.userId],
  }),
  analyticsSnapshots: many(analyticsSnapshots),
}));

export const linkedInTokensRelations = relations(linkedInTokens, ({ one }) => ({
  user: one(users, {
    fields: [linkedInTokens.userId],
    references: [users.id],
  }),
}));

export const postsRelations = relations(posts, ({ one }) => ({
  user: one(users, {
    fields: [posts.userId],
    references: [users.id],
  }),
}));

export const topicsRelations = relations(topics, ({ one }) => ({
  user: one(users, {
    fields: [topics.userId],
    references: [users.id],
  }),
}));

export const scheduledJobsRelations = relations(scheduledJobs, ({ one }) => ({
  user: one(users, {
    fields: [scheduledJobs.userId],
    references: [users.id],
  }),
}));

export const engagementActionsRelations = relations(engagementActions, ({ one }) => ({
  user: one(users, {
    fields: [engagementActions.userId],
    references: [users.id],
  }),
}));

export const templatesRelations = relations(templates, ({ one }) => ({
  user: one(users, {
    fields: [templates.userId],
    references: [users.id],
  }),
}));
