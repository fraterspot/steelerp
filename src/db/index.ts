import { createDatabase } from "@kilocode/app-builder-db";
import * as schema from "./schema";

const getDb = () => {
  const dbUrl = process.env.DB_URL;
  const dbToken = process.env.DB_TOKEN;
  if (!dbUrl || !dbToken) {
    throw new Error("Database not configured. Set DB_URL and DB_TOKEN environment variables.");
  }
  return createDatabase(schema);
};

const db = new Proxy({} as ReturnType<typeof createDatabase>, {
  get(_target, prop) {
    const database = getDb();
    return (database as any)[prop];
  },
});

export { db, getDb };