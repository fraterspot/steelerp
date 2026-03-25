import { NextResponse } from "next/server";
import { db } from "@/db";
import { projects } from "@/db/schema";

export async function GET() {
  const data = await db.select().from(projects).orderBy(projects.id);
  return NextResponse.json(data);
}

export async function POST(request: Request) {
  const body = await request.json();
  const { name, startDate, endDate, notes } = body;
  
  if (!name || !startDate) {
    return NextResponse.json({ error: "name and startDate required" }, { status: 400 });
  }
  
  const [created] = await db.insert(projects).values({
    name,
    startDate: new Date(startDate),
    endDate: endDate ? new Date(endDate) : null,
    notes: notes || null,
  }).returning();
  
  return NextResponse.json(created, { status: 201 });
}
