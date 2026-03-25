import { NextResponse } from "next/server";
import { db } from "@/db";
import { materialIssues, materialClasses, projectLocations } from "@/db/schema";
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
    return NextResponse.json([]);
  }
  
  const usageData = await db.select({
    materialClassId: materialIssues.materialClassId,
    total: sql<number>`sum(${materialIssues.quantity})`,
  })
  .from(materialIssues)
  .where(inArray(materialIssues.toLocationId, locationIds))
  .groupBy(materialIssues.materialClassId);
  
  const materialIds = usageData.map(u => u.materialClassId);
  if (materialIds.length === 0) {
    return NextResponse.json([]);
  }
  
  const materialData = await db.select().from(materialClasses).where(inArray(materialClasses.id, materialIds));
  const materialMap = new Map(materialData.map(m => [m.id, m.code]));
  
  const result = [];
  for (const row of usageData) {
    result.push({
      materialClass: materialMap.get(row.materialClassId) || "Unknown",
      quantity: Number(row.total) || 0,
    });
  }
  
  return NextResponse.json(result);
}
