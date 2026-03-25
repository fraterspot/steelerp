import { NextResponse } from "next/server";
import { db } from "@/db";
import { projectLocations } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const projectId = searchParams.get("projectId");
  
  let data;
  if (projectId) {
    data = await db.select().from(projectLocations).where(eq(projectLocations.projectId, parseInt(projectId)));
  } else {
    data = await db.select().from(projectLocations);
  }
  return NextResponse.json(data);
}

export async function POST(request: Request) {
  const body = await request.json();
  const { projectId, locationId } = body;
  
  if (!projectId || !locationId) {
    return NextResponse.json({ error: "projectId and locationId required" }, { status: 400 });
  }
  
  const [created] = await db.insert(projectLocations).values({
    projectId,
    locationId,
  }).returning();
  
  return NextResponse.json(created, { status: 201 });
}
