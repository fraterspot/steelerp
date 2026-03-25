import { NextResponse } from "next/server";
import { db } from "@/db";
import { materialClasses } from "@/db/schema";

export async function GET() {
  const data = await db.select().from(materialClasses).orderBy(materialClasses.code);
  return NextResponse.json(data);
}

export async function POST(request: Request) {
  const body = await request.json();
  const { code, name, unit } = body;
  
  if (!code || !name || !unit) {
    return NextResponse.json({ error: "code, name, and unit required" }, { status: 400 });
  }
  
  const [created] = await db.insert(materialClasses).values({
    code,
    name,
    unit,
  }).returning();
  
  return NextResponse.json(created, { status: 201 });
}
