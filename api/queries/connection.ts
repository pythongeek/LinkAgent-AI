import { drizzle } from "drizzle-orm/neon-http";
import { neon } from "@neondatabase/serverless";
import { env } from "../lib/env.js";
import * as schema from "../db/schema.js";
import * as relations from "../db/relations.js";

const fullSchema = { ...schema, ...relations };

let instance: ReturnType<typeof drizzle<typeof fullSchema>>;

export function getDb() {
  if (!instance) {
    const dbUrl = env.databaseUrl;
    if (!dbUrl) {
      throw new Error(
        "DATABASE_URL is not configured. Please set it in your environment variables."
      );
    }
    const sql = neon(dbUrl);
    instance = drizzle(sql, { schema: fullSchema });
  }
  return instance;
}
