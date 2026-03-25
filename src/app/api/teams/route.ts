import { NextResponse } from "next/server";
import { db } from "@/db";
import { teams } from "@/db/schema";

export async function GET() {
  const data = await db.select().from(teams).orderBy(teams.id);
  return NextResponse.json(data);
}

export async function POST(request: Request) {
  const body = await request.json();
  const { name, type } = body;
  
  if (!name || !type) {
    return NextResponse.json({ error: "name and type required" }, { status: 400 });
  }
  
  if (!["fabrikasi", "install", "sipil"].includes(type)) {
    return NextResponse.json({ error: "type must be fabrikasi, install, or sipil" }, { status: 400 });
  }
  
  const [created] = await db.insert(teams).values({
    name,
    type,
  }).returning();
  
  return NextResponse.json(created, { status: 201 });
}
