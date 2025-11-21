import mysql from "mysql2/promise";
import { drizzle } from "drizzle-orm/mysql2";
import { migrate } from "drizzle-orm/mysql2/migrator";
import * as schema from "../shared/schema.ts";
import { buildMysqlPoolConfig } from "../server/mysql-config.ts";

async function main() {
  console.log("Checking environment variables...");
  console.log("DATABASE_URL exists:", !!process.env.DATABASE_URL);

  if (!process.env.DATABASE_URL) {
    console.error("DATABASE_URL not found in environment variables");
    process.exit(1);
  }

  console.log("Connecting to TiDB/MySQL database...");
  const config = buildMysqlPoolConfig(process.env.DATABASE_URL);
  const pool = mysql.createPool(config);
  const db = drizzle(pool, { schema });

  console.log("Running migrations...");
  await migrate(db, { migrationsFolder: "./migrations" });

  await pool.end();
  console.log("Done!");
}

main().catch((err) => {
  console.error("Error:", err);
  process.exit(1);
});
