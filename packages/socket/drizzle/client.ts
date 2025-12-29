import "dotenv/config";
import { drizzle } from "drizzle-orm/node-postgres";
import { Client } from "pg";
import * as schema from "./schema";

export const pgClient = new Client({
  connectionString: process.env.DATABASE_URL,
});

await pgClient.connect();

export const db = drizzle(pgClient, { schema });
