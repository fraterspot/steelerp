import { NextResponse } from "next/server";
import { db } from "@/db";
import { locations } from "@/db/schema";

export async function GET() {
  const data = await db.select().from(locations).orderBy(locations.id);
  return NextResponse.json(data);
}

export async function POST(request: Request) {
  const body = await request.json();
  const { name, type, notes } = body;
  
  if (!name || !type) {
    return NextResponse.json({ error: "name and type required" }, { status: 400 });
  }
  
  if (!["village", "warehouse", "workshop", "scrap"].includes(type)) {
    return NextResponse.json({ error: "type must be village, warehouse, workshop, or scrap" }, { status: 400 });
  }
  
  const [created] = await db.insert(locations).values({
    name,
    type,
    notes: notes || null,
  }).returning();
  
  return NextResponse.json(created, { status: 201 });
}
