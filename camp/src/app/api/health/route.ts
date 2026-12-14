import { sql } from "drizzle-orm";
import { getDb } from "@/db";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const revalidate = 0;

export async function GET() {
  try {
    await getDb().execute(sql`select 1`);
    return Response.json({ ok: true });
  } catch (err) {
    console.error(
      "GET /api/health database check failed:",
      err instanceof Error ? err.message : "Unknown error"
    );
    return Response.json({ ok: false }, { status: 500 });
  }
}
