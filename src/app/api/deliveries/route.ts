import { NextResponse } from "next/server";
import { db } from "@/db";
import { deliveries, locations, materialClasses } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function GET() {
  const data = await db.select().from(deliveries).orderBy(deliveries.id);
  return NextResponse.json(data);
}

export async function POST(request: Request) {
  const body = await request.json();
  const { date, materialClassId, quantity, unitPrice, toLocationId, reference, notes } = body;
  
  if (!date || !materialClassId || !quantity || !toLocationId) {
    return NextResponse.json({ error: "date, materialClassId, quantity, toLocationId required" }, { status: 400 });
  }
  
  if (quantity <= 0) {
    return NextResponse.json({ error: "quantity must be greater than 0" }, { status: 400 });
  }
  
  if (!unitPrice) {
    return NextResponse.json({ error: "unitPrice is required for material tracking" }, { status: 400 });
  }
  
  const [mc] = await db.select().from(materialClasses).where(eq(materialClasses.id, materialClassId));
  if (!mc) {
    return NextResponse.json({ error: "materialClassId does not exist" }, { status: 400 });
  }
  
  const [targetLoc] = await db.select().from(locations).where(eq(locations.id, toLocationId));
  if (!targetLoc || targetLoc.type !== "warehouse") {
    return NextResponse.json({ error: "toLocationId must be a warehouse" }, { status: 400 });
  }
  
  if (reference) {
    const existing = await db.select().from(deliveries).where(
      eq(deliveries.reference, reference)
    );
    if (existing.length > 0) {
      return NextResponse.json({ error: "Duplicate reference number" }, { status: 409 });
    }
  }
  
  const [created] = await db.insert(deliveries).values({
    date: new Date(date),
    materialClassId,
    quantity,
    unitPrice,
    toLocationId,
    reference: reference || null,
    notes: notes || null,
  }).returning();
  
  return NextResponse.json(created, { status: 201 });
}
