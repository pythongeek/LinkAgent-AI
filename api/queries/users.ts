import { eq } from "drizzle-orm";
import * as schema from "../db/schema.js";
import type { InsertUser } from "../db/schema.js";
import { getDb } from "./connection.js";

export async function findUserByUnionId(unionId: string) {
  const rows = await getDb()
    .select()
    .from(schema.users)
    .where(eq(schema.users.unionId, unionId))
    .limit(1);
  return rows.at(0);
}

export async function upsertUser(data: InsertUser) {
  const values = { ...data };
  const updateSet: Partial<InsertUser> = {
    lastSignInAt: new Date(),
    ...data,
  };

  const db = getDb();
  const existing = await db
    .select()
    .from(schema.users)
    .where(eq(schema.users.unionId, data.unionId))
    .limit(1);

  if (existing.length > 0) {
    await db
      .update(schema.users)
      .set(updateSet)
      .where(eq(schema.users.unionId, data.unionId));
  } else {
    await db.insert(schema.users).values(values);
  }
}
