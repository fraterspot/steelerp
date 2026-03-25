import { NextResponse } from "next/server";
import { db } from "@/db";
import { deliveries, materialIssues, stockAdjustments, projectLocations, locations } from "@/db/schema";
import { eq, inArray, sql, and } from "drizzle-orm";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const projectId = searchParams.get("projectId");

  let locationIds: number[] = [];
  
  if (projectId) {
    const projectLocs = await db.select().from(projectLocations).where(eq(projectLocations.projectId, parseInt(projectId)));
    locationIds = projectLocs.map(pl => pl.locationId);
  }

  const warehouseLocs = await db.select().from(locations).where(eq(locations.type, "warehouse"));
  const scrapLocs = await db.select().from(locations).where(eq(locations.type, "scrap"));
  const allLocs = await db.select().from(locations);
  const locationMap = new Map(allLocs.map(l => [l.id, l.type]));

  const [delivered] = await db.select({
    total: sql<number>`coalesce(sum(${deliveries.quantity}), 0)`,
  }).from(deliveries);

  let issued = 0;
  let returned = 0;
  let scrap = 0;

  if (projectId && locationIds.length > 0) {
    const issues = await db.select({
      fromLocationId: materialIssues.fromLocationId,
      toLocationId: materialIssues.toLocationId,
      quantity: materialIssues.quantity,
    })
    .from(materialIssues)
    .where(inArray(materialIssues.toLocationId, locationIds));

    for (const issue of issues) {
      const fromType = locationMap.get(issue.fromLocationId);
      const toType = locationMap.get(issue.toLocationId);

      if (toType === "scrap") {
        scrap += issue.quantity;
      } else if (fromType === "warehouse" && toType !== "warehouse") {
        issued += issue.quantity;
      } else if (fromType !== "warehouse" && toType === "warehouse") {
        returned += issue.quantity;
      }
    }
  } else {
    const allIssues = await db.select({
      fromLocationId: materialIssues.fromLocationId,
      toLocationId: materialIssues.toLocationId,
      quantity: materialIssues.quantity,
    }).from(materialIssues);

    for (const issue of allIssues) {
      const fromType = locationMap.get(issue.fromLocationId);
      const toType = locationMap.get(issue.toLocationId);

      if (toType === "scrap") {
        scrap += issue.quantity;
      } else if (fromType === "warehouse") {
        issued += issue.quantity;
      } else {
        returned += issue.quantity;
      }
    }
  }

  const [lostResult] = await db.select({
    total: sql<number>`coalesce(sum(${stockAdjustments.quantityDelta}), 0)`,
  }).from(stockAdjustments).where(sql`${stockAdjustments.quantityDelta} < 0`);

  const lost = Math.abs(Number(lostResult?.total) || 0);

  return NextResponse.json({
    delivered: Number(delivered?.total) || 0,
    issued,
    returned,
    lost,
    scrap,
  });
}
