import { NextResponse } from "next/server";
import { db } from "@/db";
import { costs, locations } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function GET() {
  const data = await db.select().from(costs).orderBy(costs.id);
  return NextResponse.json(data);
}

export async function POST(request: Request) {
  const body = await request.json();
  const { date, locationId, type, description, amount, reference, notes } = body;
  
  if (!date || !locationId || !type || !description || amount === undefined) {
    return NextResponse.json({ error: "date, locationId, type, description, amount required" }, { status: 400 });
  }
  
  if (!["material", "labor", "operation"].includes(type)) {
    return NextResponse.json({ error: "type must be material, labor, or operation" }, { status: 400 });
  }
  
  if (amount <= 0) {
    return NextResponse.json({ error: "amount must be greater than 0" }, { status: 400 });
  }
  
  const [loc] = await db.select().from(locations).where(eq(locations.id, locationId));
  if (!loc) {
    return NextResponse.json({ error: "locationId must exist" }, { status: 400 });
  }
  
  const [created] = await db.insert(costs).values({
    date: new Date(date),
    locationId,
    type,
    description,
    amount,
    reference: reference || null,
    notes: notes || null,
  }).returning();
  
  return NextResponse.json(created, { status: 201 });
}
