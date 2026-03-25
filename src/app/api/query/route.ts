import { NextResponse } from "next/server";
import { db } from "@/db";
import { costs, projectLocations, materialIssues, materialClasses, locations, deliveries, stockAdjustments } from "@/db/schema";
import { eq, inArray, sql, and } from "drizzle-orm";

export async function POST(request: Request) {
  const body = await request.json();
  const { command, args } = body;
  
  if (!command || !args) {
    return NextResponse.json({ error: "command and args required" }, { status: 400 });
  }
  
  try {
    switch (command) {
      case "project-cost": {
        const { projectId } = args;
        if (!projectId) return NextResponse.json({ error: "projectId required" }, { status: 400 });
        
        const projectLocs = await db.select().from(projectLocations).where(eq(projectLocations.projectId, projectId));
        const locationIds = projectLocs.map(pl => pl.locationId);
        
        if (locationIds.length === 0) {
          return NextResponse.json({ success: true, data: { material: 0, labor: 0, operation: 0, total: 0 } });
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
        
        return NextResponse.json({ success: true, data: result });
      }
      
      case "inventory": {
        const { locationId } = args;
        if (!locationId) return NextResponse.json({ error: "locationId required" }, { status: 400 });
        
        const [loc] = await db.select().from(locations).where(eq(locations.id, locationId));
        if (!loc || loc.type !== "warehouse") {
          return NextResponse.json({ error: "locationId must be a warehouse" }, { status: 400 });
        }
        
        const materialData = await db.select().from(materialClasses);
        const result = [];
        
        for (const mc of materialData) {
          const [inQty] = await db.select({
            total: sql<number>`coalesce(sum(${deliveries.quantity}), 0)`,
          })
          .from(deliveries)
          .where(and(eq(deliveries.toLocationId, locationId), eq(deliveries.materialClassId, mc.id)));
          
          const [outQty] = await db.select({
            total: sql<number>`coalesce(sum(${materialIssues.quantity}), 0)`,
          })
          .from(materialIssues)
          .where(and(eq(materialIssues.fromLocationId, locationId), eq(materialIssues.materialClassId, mc.id)));
          
          const [adjQty] = await db.select({
            total: sql<number>`coalesce(sum(${stockAdjustments.quantityDelta}), 0)`,
          })
          .from(stockAdjustments)
          .where(and(eq(stockAdjustments.locationId, locationId), eq(stockAdjustments.materialClassId, mc.id)));
          
          const stock = (Number(inQty?.total) || 0) - (Number(outQty?.total) || 0) + (Number(adjQty?.total) || 0);
          
          result.push({
            materialClass: mc.code,
            stock,
            in: Number(inQty?.total) || 0,
            out: Number(outQty?.total) || 0,
            adjustment: Number(adjQty?.total) || 0,
          });
        }
        
        return NextResponse.json({ success: true, data: result });
      }
      
      case "material-usage": {
        const { projectId } = args;
        if (!projectId) return NextResponse.json({ error: "projectId required" }, { status: 400 });
        
        const projectLocs = await db.select().from(projectLocations).where(eq(projectLocations.projectId, projectId));
        const locationIds = projectLocs.map(pl => pl.locationId);
        
        if (locationIds.length === 0) {
          return NextResponse.json({ success: true, data: [] });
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
          return NextResponse.json({ success: true, data: [] });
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
        
        return NextResponse.json({ success: true, data: result });
      }
      
      case "location-cost": {
        const { projectId } = args;
        if (!projectId) return NextResponse.json({ error: "projectId required" }, { status: 400 });
        
        const projectLocs = await db.select().from(projectLocations).where(eq(projectLocations.projectId, projectId));
        const locationIds = projectLocs.map(pl => pl.locationId);
        
        if (locationIds.length === 0) {
          return NextResponse.json({ success: true, data: [] });
        }
        
        const locationData = await db.select().from(locations).where(inArray(locations.id, locationIds));
        const locationMap = new Map(locationData.map(l => [l.id, l.name]));
        
        const costData = await db.select({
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
        
        for (const row of costData) {
          const entry = breakdown[row.locationId];
          if (entry) {
            if (row.type === "material") entry.material = Number(row.total) || 0;
            if (row.type === "labor") entry.labor = Number(row.total) || 0;
            if (row.type === "operation") entry.operation = Number(row.total) || 0;
            entry.total += Number(row.total) || 0;
          }
        }
        
        return NextResponse.json({ success: true, data: Object.values(breakdown) });
      }
      
      default:
        return NextResponse.json({ error: `Unknown command: ${command}` }, { status: 400 });
    }
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
