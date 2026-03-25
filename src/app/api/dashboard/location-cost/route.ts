import { NextResponse } from "next/server";
import { db } from "@/db";
import { costs, projectLocations, locations, materialIssues, deliveries } from "@/db/schema";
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
  
  const locationData = await db.select().from(locations).where(inArray(locations.id, locationIds));
  const locationMap = new Map(locationData.map(l => [l.id, l.name]));
  
  const directCostData = await db.select({
    locationId: costs.locationId,
    type: costs.type,
    total: sql<number>`sum(${costs.amount})`,
  })
  .from(costs)
  .where(inArray(costs.locationId, locationIds))
  .groupBy(costs.locationId, costs.type);
  
  const breakdown: Record<number, { location: string; material: number; labor: number; operation: number; total: number }> = {};
  
  for (const locId of locationIds) {
    breakdown[locId] = { location: locationMap.get(locId) || "Unknown", material: 0, labor: 0, operation: 0, total: 0 };
  }
  
  for (const row of directCostData) {
    const entry = breakdown[row.locationId];
    if (entry) {
      if (row.type === "labor") entry.labor = Number(row.total) || 0;
      if (row.type === "operation") entry.operation = Number(row.total) || 0;
      entry.total += Number(row.total) || 0;
    }
  }
  
  const issuesPerLocation: Record<number, { materialClassId: number; quantity: number }[]> = {};
  for (const locId of locationIds) {
    issuesPerLocation[locId] = [];
  }
  
  const issues = await db.select({
    toLocationId: materialIssues.toLocationId,
    materialClassId: materialIssues.materialClassId,
    quantity: materialIssues.quantity,
  })
  .from(materialIssues)
  .where(inArray(materialIssues.toLocationId, locationIds));
  
  for (const issue of issues) {
    if (issuesPerLocation[issue.toLocationId]) {
      issuesPerLocation[issue.toLocationId].push({
        materialClassId: issue.materialClassId,
        quantity: issue.quantity,
      });
    }
  }
  
  for (const locId of locationIds) {
    const locIssues = issuesPerLocation[locId] || [];
    let materialCost = 0;
    
    for (const issue of locIssues) {
      const [delivery] = await db.select({ unitPrice: deliveries.unitPrice })
        .from(deliveries)
        .where(eq(deliveries.materialClassId, issue.materialClassId))
        .orderBy(deliveries.date)
        .limit(1);
      
      const unitPrice = delivery?.unitPrice || 0;
      materialCost += issue.quantity * unitPrice;
    }
    
    breakdown[locId].material = materialCost;
    breakdown[locId].total += materialCost;
  }
  
  return NextResponse.json(Object.values(breakdown));
}
