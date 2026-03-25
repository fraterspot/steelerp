import { NextResponse } from "next/server";
import { db } from "@/db";
import { costs, projectLocations, materialIssues, deliveries, materialClasses } from "@/db/schema";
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
  
  const directCostData = await db.select({
    type: costs.type,
    total: sql<number>`sum(${costs.amount})`,
  })
  .from(costs)
  .where(inArray(costs.locationId, locationIds))
  .groupBy(costs.type);
  
  const directCost = { labor: 0, operation: 0 };
  for (const row of directCostData) {
    if (row.type === "labor") directCost.labor = Number(row.total) || 0;
    if (row.type === "operation") directCost.operation = Number(row.total) || 0;
  }
  
  const issueData = await db.select({
    materialClassId: materialIssues.materialClassId,
    quantity: materialIssues.quantity,
  })
  .from(materialIssues)
  .where(inArray(materialIssues.toLocationId, locationIds));
  
  let materialCost = 0;
  for (const issue of issueData) {
    const deliveryPrices = await db.select({
      unitPrice: deliveries.unitPrice,
    })
    .from(deliveries)
    .where(eq(deliveries.materialClassId, issue.materialClassId))
    .orderBy(deliveries.date)
    .limit(1);
    
    const unitPrice = deliveryPrices[0]?.unitPrice || 0;
    materialCost += issue.quantity * unitPrice;
  }
  
  const total = materialCost + directCost.labor + directCost.operation;
  
  return NextResponse.json({
    material: materialCost,
    labor: directCost.labor,
    operation: directCost.operation,
    total,
  });
}
