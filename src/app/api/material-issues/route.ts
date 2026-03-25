import { NextResponse } from "next/server";
import { db } from "@/db";
import { materialIssues, locations } from "@/db/schema";
import { eq } from "drizzle-orm";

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
  
  if (quantity < 0) {
    return NextResponse.json({ error: "quantity cannot be negative" }, { status: 400 });
  }
  
  const [sourceLoc] = await db.select().from(locations).where(eq(locations.id, fromLocationId));
  if (!sourceLoc || sourceLoc.type !== "warehouse") {
    return NextResponse.json({ error: "fromLocationId must be a warehouse" }, { status: 400 });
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
