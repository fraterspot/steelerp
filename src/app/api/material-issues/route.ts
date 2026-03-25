import { NextResponse } from "next/server";
import { db } from "@/db";
import { materialIssues, locations, deliveries, stockAdjustments, materialClasses } from "@/db/schema";
import { eq, and, sql } from "drizzle-orm";

export async function GET() {
  const data = await db.select().from(materialIssues).orderBy(materialIssues.id);
  return NextResponse.json(data);
}

export async function POST(request: Request) {
  const body = await request.json();
  const { date, materialClassId, quantity, fromLocationId, toLocationId, notes } = body;
  
  if (!date || !materialClassId || !quantity || !fromLocationId || !toLocationId) {
    return NextResponse.json({ error: "date, materialClassId, quantity, fromLocationId, toLocationId required" }, { status: 400 });
  }
  
  if (quantity <= 0) {
    return NextResponse.json({ error: "quantity must be greater than 0" }, { status: 400 });
  }
  
  const [mc] = await db.select().from(materialClasses).where(eq(materialClasses.id, materialClassId));
  if (!mc) {
    return NextResponse.json({ error: "materialClassId does not exist" }, { status: 400 });
  }
  
  const [sourceLoc] = await db.select().from(locations).where(eq(locations.id, fromLocationId));
  if (!sourceLoc || sourceLoc.type !== "warehouse") {
    return NextResponse.json({ error: "fromLocationId must be a warehouse" }, { status: 400 });
  }
  
  const [destLoc] = await db.select().from(locations).where(eq(locations.id, toLocationId));
  if (!destLoc || destLoc.type === "warehouse") {
    return NextResponse.json({ error: "toLocationId must NOT be a warehouse" }, { status: 400 });
  }
  
  const [inQty] = await db.select({
    total: sql<number>`coalesce(sum(${deliveries.quantity}), 0)`,
  })
  .from(deliveries)
  .where(and(eq(deliveries.toLocationId, fromLocationId), eq(deliveries.materialClassId, materialClassId)));
  
  const [outQty] = await db.select({
    total: sql<number>`coalesce(sum(${materialIssues.quantity}), 0)`,
  })
  .from(materialIssues)
  .where(and(eq(materialIssues.fromLocationId, fromLocationId), eq(materialIssues.materialClassId, materialClassId)));
  
  const [adjQty] = await db.select({
    total: sql<number>`coalesce(sum(${stockAdjustments.quantityDelta}), 0)`,
  })
  .from(stockAdjustments)
  .where(and(eq(stockAdjustments.locationId, fromLocationId), eq(stockAdjustments.materialClassId, materialClassId)));
  
  const availableStock = (Number(inQty?.total) || 0) - (Number(outQty?.total) || 0) + (Number(adjQty?.total) || 0);
  
  if (quantity > availableStock) {
    return NextResponse.json({ 
      error: `Insufficient stock. Available: ${availableStock}, Requested: ${quantity}`,
      availableStock,
      requested: quantity
    }, { status: 400 });
  }
  
  const [created] = await db.insert(materialIssues).values({
    date: new Date(date),
    materialClassId,
    quantity,
    fromLocationId,
    toLocationId,
    notes: notes || null,
  }).returning();
  
  return NextResponse.json(created, { status: 201 });
}
