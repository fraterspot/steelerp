import { NextResponse } from "next/server";
import { db } from "@/db";
import { projects, projectLocations, locations, materialClasses, deliveries, materialIssues, stockAdjustments } from "@/db/schema";
import { eq, inArray, sql } from "drizzle-orm";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const projectId = parseInt(searchParams.get("projectId") || "0");
  
  let locationIds: number[] = [];
  let projectName = "All Projects";
  
  if (projectId) {
    const [project] = await db.select().from(projects).where(eq(projects.id, projectId));
    if (project) projectName = project.name;
    
    const projectLocs = await db.select().from(projectLocations).where(eq(projectLocations.projectId, projectId));
    locationIds = projectLocs.map(pl => pl.locationId);
  }
  
  const materialData = await db.select().from(materialClasses);
  const materialMap = new Map(materialData.map(m => [m.id, m.code]));
  
  const warehouseLocs = await db.select().from(locations).where(eq(locations.type, "warehouse"));
  const scrapLocs = await db.select().from(locations).where(eq(locations.type, "scrap"));
  const allLocs = await db.select().from(locations);
  const locationMap = new Map(allLocs.map(l => [l.id, l.type]));
  
  const rows: string[] = ["MaterialClass,Delivered,Issued,Returned,Lost,Scrap,NetUsage"];
  
  const [totalDelivered] = await db.select({
    total: sql<number>`coalesce(sum(${deliveries.quantity}), 0)`,
  }).from(deliveries);
  
  const issues = await db.select({
    fromLocationId: materialIssues.fromLocationId,
    toLocationId: materialIssues.toLocationId,
    materialClassId: materialIssues.materialClassId,
    quantity: materialIssues.quantity,
  }).from(materialIssues);
  
  const materialStats: Record<number, { delivered: number; issued: number; returned: number; lost: number; scrap: number }> = {};
  
  for (const mc of materialData) {
    materialStats[mc.id] = { delivered: 0, issued: 0, returned: 0, lost: 0, scrap: 0 };
  }
  
  for (const issue of issues) {
    const fromType = locationMap.get(issue.fromLocationId);
    const toType = locationMap.get(issue.toLocationId);
    const stats = materialStats[issue.materialClassId];
    if (!stats) continue;
    
    if (toType === "scrap") {
      stats.scrap += issue.quantity;
    } else if (fromType === "warehouse" && toType !== "warehouse") {
      stats.issued += issue.quantity;
    } else if (fromType !== "warehouse" && toType === "warehouse") {
      stats.returned += issue.quantity;
    }
  }
  
  const [lostResult] = await db.select({
    total: sql<number>`coalesce(sum(${stockAdjustments.quantityDelta}), 0)`,
  }).from(stockAdjustments).where(sql`${stockAdjustments.quantityDelta} < 0`);
  
  const totalLost = Math.abs(Number(lostResult?.total) || 0);
  
  for (const mc of materialData) {
    const stats = materialStats[mc.id];
    const netUsage = stats.issued - stats.returned - stats.lost - stats.scrap;
    
    rows.push([
      mc.code,
      stats.delivered.toString(),
      stats.issued.toString(),
      stats.returned.toString(),
      stats.lost.toString(),
      stats.scrap.toString(),
      netUsage.toString()
    ].join(","));
  }
  
  rows.push([
    "TOTAL",
    (Number(totalDelivered?.total) || 0).toString(),
    Object.values(materialStats).reduce((sum, s) => sum + s.issued, 0).toString(),
    Object.values(materialStats).reduce((sum, s) => sum + s.returned, 0).toString(),
    totalLost.toString(),
    Object.values(materialStats).reduce((sum, s) => sum + s.scrap, 0).toString(),
    "0"
  ].join(","));
  
  const csv = rows.join("\n");
  
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": `attachment; filename=material-flow-${projectId || "all"}.csv`
    }
  });
}
