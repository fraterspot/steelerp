import { NextResponse } from "next/server";
import { db } from "@/db";
import { costs, projectLocations } from "@/db/schema";
import { eq, inArray, sql } from "drizzle-orm";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const projectId = parseInt(searchParams.get("projectId") || "0");
  
  if (!projectId) {
    return NextResponse.json({ error: "projectId required" }, { status: 400 });
  }
  
  const projectLocs = await db.select().from(projectLocations).where(eq(projectLocations.projectId, projectId));
  const locationIds = projectLocs.map(pl => pl.locationId);
  
  if (locationIds.length === 0) {
    return NextResponse.json({ material: 0, labor: 0, operation: 0, total: 0 });
  }
  
  const costData = await db.select({
    type: costs.type,
    total: sql<number>`sum(${costs.amount})`,
  })
  .from(costs)
  .where(inArray(costs.locationId, locationIds))
  .groupBy(costs.type);
  
  const result = { material: 0, labor: 0, operation: 0, total: 0 };
  for (const row of costData) {
    if (row.type === "material") result.material = Number(row.total) || 0;
    if (row.type === "labor") result.labor = Number(row.total) || 0;
    if (row.type === "operation") result.operation = Number(row.total) || 0;
    result.total += Number(row.total) || 0;
  }
  
  return NextResponse.json(result);
}
