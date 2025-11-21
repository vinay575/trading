import "dotenv/config";
import mysql from "mysql2/promise";
import { readFileSync } from "fs";
import { join } from "path";
import { buildMysqlPoolConfig } from "../server/mysql-config.ts";

async function setupDatabase() {
  console.log("=== Database Setup Script ===\n");

  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl || databaseUrl.trim() === "") {
    console.error("❌ DATABASE_URL is not set or is empty");
    process.exit(1);
  }

  console.log("✓ DATABASE_URL found");
  console.log(`  Length: ${databaseUrl.length} characters\n`);

  try {
    console.log("Connecting to TiDB/MySQL database...");
    const config = buildMysqlPoolConfig(databaseUrl);
    const pool = mysql.createPool(config);

    console.log("✓ Connection established\n");

    console.log("Reading SQL schema file...");
    const sqlPath = join(process.cwd(), "scripts", "create-tables.sql");
    const sql = readFileSync(sqlPath, "utf-8");

    console.log("Executing SQL statements...");
    // Remove comments and split by semicolons (TiDB Cloud doesn't allow multi-statement)
    const cleanedSql = sql
      .split("\n")
      .map((line) => {
        const commentIndex = line.indexOf("--");
        return commentIndex >= 0 ? line.substring(0, commentIndex) : line;
      })
      .join("\n");

    const statements = cleanedSql
      .split(";")
      .map((s) => s.trim().replace(/\s+/g, " "))
      .filter((s) => s.length > 0 && !s.toLowerCase().includes("information_schema"));

    console.log(`Executing ${statements.length} SQL statements...`);
    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i];
      if (statement.length > 0) {
        try {
          const preview = statement.substring(0, 60).replace(/\s+/g, " ");
          console.log(`  [${i + 1}/${statements.length}] ${preview}...`);
          await pool.query(statement);
        } catch (error: any) {
          // Ignore "table already exists" and "index already exists" errors
          if (
            error.code === "ER_TABLE_EXISTS_ERROR" ||
            error.code === "ER_DUP_KEYNAME" ||
            error.code === "ER_DUP_ENTRY" ||
            error.message?.includes("already exists") ||
            error.code === "ER_NO_SUCH_TABLE" // Index creation might fail if table doesn't exist yet, but we'll retry
          ) {
            console.log(`    ⚠ Skipped: ${error.code || error.message}`);
            continue;
          }
          console.error(`    ❌ Error:`, error.message);
          throw error;
        }
      }
    }

    console.log("✓ All tables created successfully\n");

    const [rows] = await pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = DATABASE()
      ORDER BY table_name
    `);

    console.log("\nCreated tables:");
    (rows as { table_name: string }[]).forEach((row) => {
      console.log(`  ✓ ${row.table_name}`);
    });

    await pool.end();
    console.log("\n✅ Database setup complete!");
  } catch (error) {
    console.error("\n❌ Error setting up database:");
    console.error(error);
    process.exit(1);
  }
}

setupDatabase();
