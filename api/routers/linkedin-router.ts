import { z } from "zod";
import { createRouter, publicQuery } from "../middleware.js";
import { getDb } from "../queries/connection.js";
import { linkedInTokens } from "../db/schema.js";
import { eq } from "drizzle-orm";
import {
  getLinkedInAuthUrl,
  exchangeLinkedInCode,
  refreshLinkedInToken,
  getProfile,
} from "../services/linkedin-api.js";

const LINKEDIN_SCOPES = [
  "openid",
  "profile",
  "w_member_social",
  "email",
  "r_verify",
  "r_profile_basicinfo",
];

export const linkedinRouter = createRouter({
  // Get LinkedIn OAuth URL
  authUrl: publicQuery
    .input(
      z.object({
        redirectUri: z.string().url(),
        state: z.string().min(1),
      })
    )
    .query(({ input }) => {
      const url = getLinkedInAuthUrl(
        input.state,
        LINKEDIN_SCOPES,
        input.redirectUri
      );
      return { url };
    }),

  // Exchange code for token
  exchangeCode: publicQuery
    .input(
      z.object({
        code: z.string().min(1),
        redirectUri: z.string().url(),
        userId: z.number().int().positive(),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();

      const tokenData = await exchangeLinkedInCode(
        input.code,
        input.redirectUri
      );

      // Get profile to extract member URN
      const profile = await getProfile(tokenData.access_token) as any;
      const memberUrn = `urn:li:person:${profile.id}`;

      // Check if token exists
      const existing = await db.query.linkedInTokens.findFirst({
        where: (t, { eq: e }) => e(t.userId, input.userId),
      });

      if (existing) {
        await db
          .update(linkedInTokens)
          .set({
            accessToken: tokenData.access_token,
            refreshToken: tokenData.refresh_token || existing.refreshToken,
            tokenExpiresAt: new Date(
              Date.now() + tokenData.expires_in * 1000
            ),
            memberUrn,
            scope: tokenData.scope || LINKEDIN_SCOPES.join(" "),
            isActive: true,
            updatedAt: new Date(),
          })
          .where(eq(linkedInTokens.id, existing.id));
      } else {
        await db.insert(linkedInTokens).values({
          userId: input.userId,
          accessToken: tokenData.access_token,
          refreshToken: tokenData.refresh_token || "",
          tokenExpiresAt: new Date(Date.now() + tokenData.expires_in * 1000),
          memberUrn,
          scope: tokenData.scope || LINKEDIN_SCOPES.join(" "),
          isActive: true,
        });
      }

      return { success: true, memberUrn };
    }),

  // Get connection status
  status: publicQuery
    .input(z.object({ userId: z.number().int().positive() }))
    .query(async ({ input }) => {
      const db = getDb();
      const token = await db.query.linkedInTokens.findFirst({
        where: (t, { and: a, eq: e }) =>
          a(e(t.userId, input.userId), e(t.isActive, true)),
      });

      if (!token) {
        return { connected: false };
      }

      const isExpiring =
        token.tokenExpiresAt &&
        new Date(token.tokenExpiresAt).getTime() - Date.now() < 7 * 86400000;

      return {
        connected: true,
        memberUrn: token.memberUrn,
        isExpiring,
        expiresAt: token.tokenExpiresAt,
      };
    }),

  // Disconnect LinkedIn
  disconnect: publicQuery
    .input(z.object({ userId: z.number().int().positive() }))
    .mutation(async ({ input }) => {
      const db = getDb();
      await db
        .update(linkedInTokens)
        .set({ isActive: false, updatedAt: new Date() })
        .where(eq(linkedInTokens.userId, input.userId));

      return { success: true };
    }),

  // Refresh token manually
  refreshToken: publicQuery
    .input(z.object({ userId: z.number().int().positive() }))
    .mutation(async ({ input }) => {
      const db = getDb();
      const token = await db.query.linkedInTokens.findFirst({
        where: (t, { and: a, eq: e }) =>
          a(e(t.userId, input.userId), e(t.isActive, true)),
      });

      if (!token?.refreshToken) {
        throw new Error("No refresh token available");
      }

      const data = await refreshLinkedInToken(token.refreshToken);

      await db
        .update(linkedInTokens)
        .set({
          accessToken: data.access_token,
          tokenExpiresAt: new Date(Date.now() + data.expires_in * 1000),
          refreshToken: data.refresh_token || token.refreshToken,
          updatedAt: new Date(),
        })
        .where(eq(linkedInTokens.id, token.id));

      return { success: true };
    }),
});
