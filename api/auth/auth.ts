/**
 * Auth module — session management via signed JWTs.
 *
 * Previously relied on Kimi's external OAuth server.
 * Now works standalone: LinkedIn OAuth is the primary login path,
 * and sessions are signed locally using APP_SECRET.
 */

import type { Context } from "hono";
import { setCookie } from "hono/cookie";
import * as cookie from "cookie";
import { env } from "../lib/env.js";
import { getSessionCookieOptions } from "../lib/cookies.js";
import { Session } from "../contracts/constants.js";
import { Errors } from "../contracts/errors.js";
import { signSessionToken, verifySessionToken } from "./session.js";
import { findUserByUnionId, upsertUser } from "../queries/users.js";

// ── Internal helpers ──────────────────────────

/**
 * Authenticate a request by reading the session cookie and verifying the JWT.
 * Returns the user record if valid, throws Errors.forbidden otherwise.
 */
export async function authenticateRequest(headers: Headers) {
  const cookies = cookie.parse(headers.get("cookie") || "");
  const token = cookies[Session.cookieName];
  if (!token) {
    console.warn("[auth] No session cookie found in request.");
    throw Errors.forbidden("Invalid authentication token.");
  }
  const claim = await verifySessionToken(token);
  if (!claim) {
    throw Errors.forbidden("Invalid authentication token.");
  }
  const user = await findUserByUnionId(claim.unionId);
  if (!user) {
    throw Errors.forbidden("User not found. Please re-login.");
  }
  return user;
}

/**
 * Create a signed session cookie after a successful LinkedIn OAuth callback.
 * Called by boot.ts after exchanging the LinkedIn code for an access token.
 */
export async function createLinkedInSession(
  c: Context,
  linkedinUserId: string,
  name: string,
  avatar: string,
): Promise<void> {
  await upsertUser({
    unionId: linkedinUserId,
    name,
    avatar,
    lastSignInAt: new Date(),
  });

  const token = await signSessionToken({
    unionId: linkedinUserId,
    clientId: env.linkedinClientId || env.appId || "linkedpulse",
  });

  const cookieOpts = getSessionCookieOptions(c.req.raw.headers);
  setCookie(c, Session.cookieName, token, {
    ...cookieOpts,
    maxAge: Session.maxAgeMs / 1000,
  });
}



// Re-export for backward compatibility
export { signSessionToken, verifySessionToken };
