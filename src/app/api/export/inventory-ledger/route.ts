import { NextResponse } from "next/server";
import { db } from "@/db";
import { locations, materialClasses, deliveries, materialIssues, stockAdjustments } from "@/db/schema";
import { eq, sql, and } from "drizzle-orm";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const locationId = parseInt(searchParams.get("locationId") || "0");
  
  if (!locationId) {
    return NextResponse.json({ error: "locationId required" }, { status: 400 });
  }
  
  const [loc] = await db.select().from(locations).where(eq(locations.id, locationId));
  if (!loc) {
    return NextResponse.json({ error: "Location not found" }, { status: 404 });
  }
  
  const materialData = await db.select().from(materialClasses);
  const materialMap = new Map(materialData.map(m => [m.id, { code: m.code }]));
  
  const rows: string[] = ["Date,Location,MaterialClass,MovementType,QtyIn,QtyOut,UnitPrice,Value,Reference,Notes"];
  
  const deliveriesData = await db.select({
    date: deliveries.date,
    materialClassId: deliveries.materialClassId,
    quantity: deliveries.quantity,
    unitPrice: deliveries.unitPrice,
    reference: deliveries.reference,
    notes: deliveries.notes,
  })
  .from(deliveries)
  .where(eq(deliveries.toLocationId, locationId));
  
  for (const d of deliveriesData) {
    const date = d.date ? new Date(d.date).toISOString().split("T")[0] : "";
    const value = d.quantity * (d.unitPrice || 0);
    rows.push([
      date,
      loc.name,
      materialMap.get(d.materialClassId)?.code || "",
      "delivery",
      d.quantity.toString(),
      "",
      (d.unitPrice || 0).toString(),
      value.toFixed(2),
      d.reference || "",
      d.notes || ""
    ].join(","));
  }
  
  const issuesData = await db.select({
    date: materialIssues.date,
    fromLocationId: materialIssues.fromLocationId,
    toLocationId: materialIssues.toLocationId,
    materialClassId: materialIssues.materialClassId,
    quantity: materialIssues.quantity,
    notes: materialIssues.notes,
  })
  .from(materialIssues);
  
  for (const issue of issuesData) {
    const [delivery] = await db.select({ unitPrice: deliveries.unitPrice })
      .from(deliveries)
      .where(eq(deliveries.materialClassId, issue.materialClassId))
      .orderBy(deliveries.date)
      .limit(1);
    const unitPrice = delivery?.unitPrice || 0;
    
    if (issue.fromLocationId === locationId) {
      const date = issue.date ? new Date(issue.date).toISOString().split("T")[0] : "";
      const value = issue.quantity * unitPrice;
      rows.push([
        date,
        loc.name,
        materialMap.get(issue.materialClassId)?.code || "",
        "issue",
        "",
        issue.quantity.toString(),
        unitPrice.toString(),
        value.toFixed(2),
        "",
        issue.notes || ""
      ].join(","));
    }
    
    if (issue.toLocationId === locationId) {
      const date = issue.date ? new Date(issue.date).toISOString().split("T")[0] : "";
      const value = issue.quantity * unitPrice;
      rows.push([
        date,
        loc.name,
        materialMap.get(issue.materialClassId)?.code || "",
        "return",
        issue.quantity.toString(),
        "",
        unitPrice.toString(),
        value.toFixed(2),
        "",
        issue.notes || ""
      ].join(","));
    }
  }
  
  const adjustmentsData = await db.select({
    date: stockAdjustments.date,
    materialClassId: stockAdjustments.materialClassId,
    locationId: stockAdjustments.locationId,
    quantityDelta: stockAdjustments.quantityDelta,
    referenceNote: stockAdjustments.referenceNote,
  })
  .from(stockAdjustments)
  .where(eq(stockAdjustments.locationId, locationId));
  
  for (const adj of adjustmentsData) {
    const [delivery] = await db.select({ unitPrice: deliveries.unitPrice })
      .from(deliveries)
      .where(eq(deliveries.materialClassId, adj.materialClassId))
      .orderBy(deliveries.date)
      .limit(1);
    const unitPrice = delivery?.unitPrice || 0;
    
    const date = adj.date ? new Date(adj.date).toISOString().split("T")[0] : "";
    const qtyIn = adj.quantityDelta > 0 ? adj.quantityDelta.toString() : "";
    const qtyOut = adj.quantityDelta < 0 ? Math.abs(adj.quantityDelta).toString() : "";
    const value = Math.abs(adj.quantityDelta) * unitPrice;
    const movementType = adj.quantityDelta < 0 ? "adjustment" : "adjustment";
    
    rows.push([
      date,
      loc.name,
      materialMap.get(adj.materialClassId)?.code || "",
      movementType,
      qtyIn,
      qtyOut,
      unitPrice.toString(),
      value.toFixed(2),
      "",
      adj.referenceNote || ""
    ].join(","));
  }
  
  rows.sort((a, b) => {
    if (a === b) return 0;
    const dateA = a.split(",")[0];
    const dateB = b.split(",")[0];
    return dateA.localeCompare(dateB);
  });
  
  const csv = rows.join("\n");
  
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": `attachment; filename=inventory-ledger-${locationId}.csv`
    }
  });
}
