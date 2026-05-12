import * as jose from "jose";
import { env } from "../lib/env.js";
import type { SessionPayload } from "./types.js";

const JWT_ALG = "HS256";

export async function signSessionToken(
  payload: SessionPayload,
): Promise<string> {
  const secretValue = env.appSecret || process.env.APP_SECRET || "";
  if (!secretValue) {
    throw new Error("APP_SECRET is not configured. Please set it in your environment variables.");
  }
  const secret = new TextEncoder().encode(secretValue);
  return new jose.SignJWT(payload)
    .setProtectedHeader({ alg: JWT_ALG })
    .setIssuedAt()
    .setExpirationTime("1 year")
    .sign(secret);
}

export async function verifySessionToken(
  token: string,
): Promise<SessionPayload | null> {
  if (!token) {
    console.warn("[session] No token provided for verification.");
    return null;
  }
  try {
    const secretValue = env.appSecret || process.env.APP_SECRET || "";
    if (!secretValue) {
      console.warn("[session] APP_SECRET is not configured.");
      return null;
    }
    const secret = new TextEncoder().encode(secretValue);
    const { payload } = await jose.jwtVerify(token, secret, {
      algorithms: [JWT_ALG],
    });
    const { unionId, clientId } = payload;
    if (!unionId || !clientId) {
      console.warn("[session] JWT payload missing required fields.");
      return null;
    }
    return { unionId, clientId } as SessionPayload;
  } catch (error) {
    console.warn("[session] JWT verification failed:", error);
    return null;
  }
}
