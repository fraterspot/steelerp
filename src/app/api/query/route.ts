import { NextResponse } from "next/server";
import { db } from "@/db";
import { costs, projectLocations, materialIssues, materialClasses, locations, deliveries, stockAdjustments, payments } from "@/db/schema";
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
          const [delivery] = await db.select({ unitPrice: deliveries.unitPrice })
            .from(deliveries)
            .where(eq(deliveries.materialClassId, issue.materialClassId))
            .orderBy(deliveries.date)
            .limit(1);
          
          const unitPrice = delivery?.unitPrice || 0;
          materialCost += issue.quantity * unitPrice;
        }
        
        const total = materialCost + directCost.labor + directCost.operation;
        
        return NextResponse.json({ success: true, data: { material: materialCost, labor: directCost.labor, operation: directCost.operation, total } });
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
        
        const issues = await db.select({
          toLocationId: materialIssues.toLocationId,
          materialClassId: materialIssues.materialClassId,
          quantity: materialIssues.quantity,
        })
        .from(materialIssues)
        .where(inArray(materialIssues.toLocationId, locationIds));
        
        const issuesPerLocation: Record<number, { materialClassId: number; quantity: number }[]> = {};
        for (const locId of locationIds) {
          issuesPerLocation[locId] = [];
        }
        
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
        
        return NextResponse.json({ success: true, data: Object.values(breakdown) });
      }
      
      case "inventory-value": {
        const { locationId } = args;
        if (!locationId) return NextResponse.json({ error: "locationId required" }, { status: 400 });
        
        const [loc] = await db.select().from(locations).where(eq(locations.id, locationId));
        if (!loc || (loc.type !== "warehouse" && loc.type !== "scrap")) {
          return NextResponse.json({ error: "locationId must be a warehouse or scrap" }, { status: 400 });
        }
        
        const materialData = await db.select().from(materialClasses);
        const items: { materialClass: string; qty: number; unitPrice: number; value: number }[] = [];
        let totalValue = 0;
        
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
          
          if (stock > 0) {
            const [latestDelivery] = await db.select({ unitPrice: deliveries.unitPrice })
              .from(deliveries)
              .where(and(eq(deliveries.toLocationId, locationId), eq(deliveries.materialClassId, mc.id)))
              .orderBy(deliveries.date)
              .limit(1);
            
            const unitPrice = latestDelivery?.unitPrice || 0;
            const value = stock * unitPrice;
            
            if (unitPrice > 0) {
              items.push({ materialClass: mc.code, qty: stock, unitPrice, value });
              totalValue += value;
            }
          }
        }
        
        return NextResponse.json({ success: true, data: { totalValue, items } });
      }
      
      case "inv-status": {
        const { reference } = args;
        if (!reference) return NextResponse.json({ error: "reference required" }, { status: 400 });
        
        const deliveryData = await db.select({ quantity: deliveries.quantity, unitPrice: deliveries.unitPrice })
          .from(deliveries)
          .where(eq(deliveries.reference, reference));
        
        let ordered = 0;
        for (const d of deliveryData) {
          ordered += (d.quantity || 0) * (d.unitPrice || 0);
        }
        
        const paymentData = await db.select({ amount: payments.amount })
          .from(payments)
          .where(eq(payments.reference, reference));
        
        let paid = 0;
        for (const p of paymentData) {
          paid += p.amount || 0;
        }
        
        return NextResponse.json({ success: true, data: { reference, ordered, paid, outstanding: ordered - paid } });
      }
      
      case "cashflow": {
        const [totalPaidResult] = await db.select({
          total: sql<number>`coalesce(sum(${payments.amount}), 0)`,
        }).from(payments);
        
        const deliveryData = await db.select({ quantity: deliveries.quantity, unitPrice: deliveries.unitPrice })
          .from(deliveries)
          .where(sql`${deliveries.unitPrice} is not null`);
        
        let totalOrdered = 0;
        for (const d of deliveryData) {
          totalOrdered += (d.quantity || 0) * (d.unitPrice || 0);
        }
        
        const totalPaid = Number(totalPaidResult?.total) || 0;
        
        return NextResponse.json({ success: true, data: { totalOrdered, totalPaid, totalOutstanding: totalOrdered - totalPaid } });
      }
      
      case "inventory-summary": {
        const materialData = await db.select().from(materialClasses);
        const warehouseLocs = await db.select().from(locations).where(eq(locations.type, "warehouse"));
        const scrapLocs = await db.select().from(locations).where(eq(locations.type, "scrap"));
        
        let warehouseValue = 0;
        let scrapValue = 0;
        
        for (const mc of materialData) {
          for (const wh of warehouseLocs) {
            const [inQty] = await db.select({ total: sql`coalesce(sum(${deliveries.quantity}), 0)` })
              .from(deliveries).where(and(eq(deliveries.toLocationId, wh.id), eq(deliveries.materialClassId, mc.id)));
            const [outQty] = await db.select({ total: sql`coalesce(sum(${materialIssues.quantity}), 0)` })
              .from(materialIssues).where(and(eq(materialIssues.fromLocationId, wh.id), eq(materialIssues.materialClassId, mc.id)));
            const [adjQty] = await db.select({ total: sql`coalesce(sum(${stockAdjustments.quantityDelta}), 0)` })
              .from(stockAdjustments).where(and(eq(stockAdjustments.locationId, wh.id), eq(stockAdjustments.materialClassId, mc.id)));
            
            const stock = (Number(inQty?.total) || 0) - (Number(outQty?.total) || 0) + (Number(adjQty?.total) || 0);
            if (stock > 0) {
              const [latest] = await db.select({ unitPrice: deliveries.unitPrice })
                .from(deliveries).where(and(eq(deliveries.toLocationId, wh.id), eq(deliveries.materialClassId, mc.id))).orderBy(deliveries.date).limit(1);
              warehouseValue += stock * (latest?.unitPrice || 0);
            }
          }
          
          for (const scrap of scrapLocs) {
            const [inQty] = await db.select({ total: sql`coalesce(sum(${materialIssues.quantity}), 0)` })
              .from(materialIssues).where(and(eq(materialIssues.toLocationId, scrap.id), eq(materialIssues.materialClassId, mc.id)));
            const stock = Number(inQty?.total) || 0;
            if (stock > 0) {
              const [latest] = await db.select({ unitPrice: deliveries.unitPrice })
                .from(deliveries).orderBy(deliveries.date).limit(1);
              scrapValue += stock * (latest?.unitPrice || 0) * 0.3;
            }
          }
        }
        
        return NextResponse.json({ success: true, data: { warehouseValue, scrapValue, totalValue: warehouseValue + scrapValue } });
      }
      
      case "material-flow": {
        const { projectId } = args;
        
        let locationIds: number[] = [];
        if (projectId) {
          const projectLocs = await db.select().from(projectLocations).where(eq(projectLocations.projectId, projectId));
          locationIds = projectLocs.map(pl => pl.locationId);
        }
        
        const warehouseLocs = await db.select().from(locations).where(eq(locations.type, "warehouse"));
        const scrapLocs = await db.select().from(locations).where(eq(locations.type, "scrap"));
        const allLocs = await db.select().from(locations);
        const locationMap = new Map(allLocs.map(l => [l.id, l.type]));
        
        const [delivered] = await db.select({ total: sql`coalesce(sum(${deliveries.quantity}), 0)` }).from(deliveries);
        
        let issued = 0, returned = 0, scrap = 0;
        
        const issues = await db.select({ fromLocationId: materialIssues.fromLocationId, toLocationId: materialIssues.toLocationId, quantity: materialIssues.quantity })
          .from(materialIssues).where(projectId ? inArray(materialIssues.toLocationId, locationIds) : undefined);
        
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
        
        const [lostResult] = await db.select({ total: sql`coalesce(sum(${stockAdjustments.quantityDelta}), 0)` })
          .from(stockAdjustments).where(sql`${stockAdjustments.quantityDelta} < 0`);
        
        return NextResponse.json({ success: true, data: { delivered: Number(delivered?.total) || 0, issued, returned, lost: Math.abs(Number(lostResult?.total) || 0), scrap } });
      }
      
      case "export": {
        const { type, projectId, locationId } = args;
        if (!type) return NextResponse.json({ error: "export type required" }, { status: 400 });
        
        let url = "";
        if (type === "project-ledger" && projectId) {
          url = `/api/export/project-ledger?projectId=${projectId}`;
        } else if (type === "material-flow" && projectId) {
          url = `/api/export/material-flow?projectId=${projectId}`;
        } else if (type === "inventory" && locationId) {
          url = `/api/export/inventory-ledger?locationId=${locationId}`;
        } else if (type === "cashflow") {
          url = "/api/export/cashflow";
        }
        
        if (url) {
          return NextResponse.json({ success: true, data: { url } });
        }
        return NextResponse.json({ error: "Invalid export parameters" }, { status: 400 });
      }
      
      default:
        return NextResponse.json({ error: `Unknown command: ${command}` }, { status: 400 });
    }
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
