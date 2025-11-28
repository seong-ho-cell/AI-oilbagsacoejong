import { Pool, neonConfig } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-serverless';
import ws from "ws";
import * as schema from "@shared/schema";

neonConfig.webSocketConstructor = ws;

// DATABASE_URL이 없으면 경고만 출력하고 계속 진행 (MemStorage 사용 시)
if (!process.env.DATABASE_URL) {
  console.warn(
    "⚠️  DATABASE_URL is not set. Database features will be disabled. Using in-memory storage instead.",
  );
}

export const pool = process.env.DATABASE_URL ? new Pool({ connectionString: process.env.DATABASE_URL }) : null as any;
export const db = process.env.DATABASE_URL ? drizzle({ client: pool, schema }) : null as any;