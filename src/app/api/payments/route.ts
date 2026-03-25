import { NextResponse } from "next/server";
import { db } from "@/db";
import { payments } from "@/db/schema";

export async function GET() {
  const data = await db.select().from(payments).orderBy(payments.id);
  return NextResponse.json(data);
}

export async function POST(request: Request) {
  const body = await request.json();
  const { date, reference, amount, vendor, notes } = body;
  
  if (!date || !reference || !amount) {
    return NextResponse.json({ error: "date, reference, amount required" }, { status: 400 });
  }
  
  if (amount <= 0) {
    return NextResponse.json({ error: "amount must be greater than 0" }, { status: 400 });
  }
  
  const [created] = await db.insert(payments).values({
    date: new Date(date),
    reference,
    amount,
    vendor: vendor || null,
    notes: notes || null,
  }).returning();
  
  return NextResponse.json(created, { status: 201 });
}
