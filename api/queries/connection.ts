import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { env } from "../lib/env.js";
import * as schema from "../db/schema.js";
import * as relations from "../db/relations.js";

const fullSchema = { ...schema, ...relations };

let instance: ReturnType<typeof drizzle<typeof fullSchema>>;
let poolConnection: Pool;

export function getDb() {
  if (!instance) {
    if (!poolConnection) {
      const dbUrl = env.databaseUrl;
      if (!dbUrl) {
        throw new Error(
          "DATABASE_URL is not configured. Please set it in your environment variables."
        );
      }
      poolConnection = new Pool({
        connectionString: dbUrl,
        ssl: {
          rejectUnauthorized: false,
        },
        // Vercel serverless: keep connections short
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 10000,
        max: 10,
      });
    }
    instance = drizzle(poolConnection, { schema: fullSchema });
  }
  return instance;
}
