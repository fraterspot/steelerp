import { NextResponse } from "next/server";
import { db } from "@/db";
import { stockAdjustments, locations } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function GET() {
  const data = await db.select().from(stockAdjustments).orderBy(stockAdjustments.id);
  return NextResponse.json(data);
}

export async function POST(request: Request) {
  const body = await request.json();
  const { date, materialClassId, locationId, quantityDelta, referenceNote } = body;
  
  if (!date || !materialClassId || !locationId || quantityDelta === undefined || !referenceNote) {
    return NextResponse.json({ error: "date, materialClassId, locationId, quantityDelta, referenceNote required" }, { status: 400 });
  }
  
  const [targetLoc] = await db.select().from(locations).where(eq(locations.id, locationId));
  if (!targetLoc || targetLoc.type !== "warehouse") {
    return NextResponse.json({ error: "locationId must be a warehouse" }, { status: 400 });
  }
  
  const [created] = await db.insert(stockAdjustments).values({
    date: new Date(date),
    materialClassId,
    locationId,
    quantityDelta,
    referenceNote,
  }).returning();
  
  return NextResponse.json(created, { status: 201 });
}
