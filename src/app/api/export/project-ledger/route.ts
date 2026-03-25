import { NextResponse } from "next/server";
import { db } from "@/db";
import { projects, locations, projectLocations, materialIssues, materialClasses, costs, deliveries } from "@/db/schema";
import { eq, inArray, sql, and } from "drizzle-orm";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const projectId = parseInt(searchParams.get("projectId") || "0");
  
  if (!projectId) {
    return NextResponse.json({ error: "projectId required" }, { status: 400 });
  }
  
  const [project] = await db.select().from(projects).where(eq(projects.id, projectId));
  if (!project) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }
  
  const projectLocs = await db.select().from(projectLocations).where(eq(projectLocations.projectId, projectId));
  const locationIds = projectLocs.map(pl => pl.locationId);
  
  if (locationIds.length === 0) {
    return NextResponse.json({ error: "No locations assigned to project" }, { status: 400 });
  }
  
  const locationData = await db.select().from(locations).where(inArray(locations.id, locationIds));
  const locationMap = new Map(locationData.map(l => [l.id, { name: l.name, type: l.type }]));
  
  const materialData = await db.select().from(materialClasses);
  const materialMap = new Map(materialData.map(m => [m.id, { code: m.code, unit: m.unit }]));
  
  const rows: string[] = ["Date,Project,Location,LocationType,Category,SubCategory,Description,MaterialClass,Qty,Unit,UnitPrice,Amount,Source,Reference"];
  
  const materialIssuesData = await db.select({
    date: materialIssues.date,
    toLocationId: materialIssues.toLocationId,
    materialClassId: materialIssues.materialClassId,
    quantity: materialIssues.quantity,
    notes: materialIssues.notes,
  })
  .from(materialIssues)
  .where(inArray(materialIssues.toLocationId, locationIds));
  
  for (const issue of materialIssuesData) {
    const loc = locationMap.get(issue.toLocationId);
    const mc = materialMap.get(issue.materialClassId);
    const delivery = await db.select({ unitPrice: deliveries.unitPrice })
      .from(deliveries)
      .where(eq(deliveries.materialClassId, issue.materialClassId))
      .orderBy(deliveries.date)
      .limit(1);
    const unitPrice = delivery[0]?.unitPrice || 0;
    const amount = issue.quantity * unitPrice;
    
    const date = issue.date ? new Date(issue.date).toISOString().split("T")[0] : "";
    rows.push([
      date,
      project.name,
      loc?.name || "",
      loc?.type || "",
      "material",
      "issue",
      issue.notes || "",
      mc?.code || "",
      issue.quantity.toString(),
      mc?.unit || "",
      unitPrice.toString(),
      amount.toFixed(2),
      "issue",
      ""
    ].join(","));
  }
  
  const costData = await db.select({
    date: costs.date,
    locationId: costs.locationId,
    type: costs.type,
    description: costs.description,
    amount: costs.amount,
    reference: costs.reference,
    notes: costs.notes,
  })
  .from(costs)
  .where(inArray(costs.locationId, locationIds));
  
  for (const cost of costData) {
    const loc = locationMap.get(cost.locationId);
    const date = cost.date ? new Date(cost.date).toISOString().split("T")[0] : "";
    rows.push([
      date,
      project.name,
      loc?.name || "",
      loc?.type || "",
      cost.type,
      "cost",
      cost.description,
      "",
      "",
      "",
      "",
      cost.amount.toFixed(2),
      "cost",
      cost.reference || ""
    ].join(","));
  }
  
  rows.sort((a, b) => {
    if (a === b) return 0;
    const dateA = a.split(",")[0];
    const dateB = b.split(",")[0];
    return dateA.localeCompare(dateB);
  });
  
  const csv = rows.join("\n");
  
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": `attachment; filename=project-ledger-${projectId}.csv`
    }
  });
}
