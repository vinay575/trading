import { createPool, type Pool } from "mysql2/promise";
import { drizzle } from "drizzle-orm/mysql2";
import * as schema from "@shared/schema";
import { buildMysqlPoolConfig, type MysqlPoolConfig } from "./mysql-config";

console.log("[DB] Checking DATABASE_URL:", !!process.env.DATABASE_URL);
console.log("[DB] DATABASE_URL length:", process.env.DATABASE_URL?.length || 0);
console.log("[DB] PGDATABASE:", process.env.PGDATABASE || "NOT SET");
console.log("[DB] PGHOST:", process.env.PGHOST || "NOT SET");

export const hasDatabase = !!process.env.DATABASE_URL && process.env.DATABASE_URL.length > 0;

let pool: Pool | undefined;
let db: Awaited<ReturnType<typeof drizzle<typeof schema>>> | undefined;
let poolConfig: MysqlPoolConfig | undefined;

if (hasDatabase) {
  try {
    console.log("[DB] Initializing database connection...");
    poolConfig = buildMysqlPoolConfig(process.env.DATABASE_URL!);
    pool = createPool(poolConfig);
    db = drizzle(pool, { schema, mode: "default" }) as any;
    console.log("[DB] Database connection initialized");
  } catch (error) {
    console.error("[DB] Failed to initialize database connection:", error);
  }
} else {
  console.log("[DB] DATABASE_URL not available - using fallback storage");
}

export { pool, db, poolConfig };
