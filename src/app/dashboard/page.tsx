import { db } from "@/db";
import { projects, projectLocations, locations, costs, deliveries, materialIssues, stockAdjustments, materialClasses } from "@/db/schema";
import { eq, inArray, sql, and } from "drizzle-orm";
import { redirect } from "next/navigation";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ projectId?: string; warehouseId?: string }>;
}) {
  const params = await searchParams;
  const projectId = params.projectId ? parseInt(params.projectId) : null;
  const warehouseId = params.warehouseId ? parseInt(params.warehouseId) : null;

  const allProjects = await db.select().from(projects).orderBy(projects.id);
  const allLocations = await db.select().from(locations).orderBy(locations.name);
  const warehouses = allLocations.filter(l => l.type === "warehouse");
  const materialData = await db.select().from(materialClasses).orderBy(materialClasses.code);

  let costSummary = { material: 0, labor: 0, operation: 0, total: 0 };
  let locationBreakdown: { location: string; material: number; labor: number; operation: number; total: number }[] = [];
  let inventory: { materialClass: string; stock: number }[] = [];

  if (projectId) {
    const projectLocs = await db.select().from(projectLocations).where(eq(projectLocations.projectId, projectId));
    const locationIds = projectLocs.map(pl => pl.locationId);

    if (locationIds.length > 0) {
      const costData = await db.select({
        type: costs.type,
        total: sql<number>`sum(${costs.amount})`,
      })
      .from(costs)
      .where(inArray(costs.locationId, locationIds))
      .groupBy(costs.type);

      for (const row of costData) {
        if (row.type === "material") costSummary.material = Number(row.total) || 0;
        if (row.type === "labor") costSummary.labor = Number(row.total) || 0;
        if (row.type === "operation") costSummary.operation = Number(row.total) || 0;
        costSummary.total += Number(row.total) || 0;
      }

      const locationData = await db.select().from(locations).where(inArray(locations.id, locationIds));
      const locationMap = new Map(locationData.map(l => [l.id, l.name]));

      const locCostData = await db.select({
        locationId: costs.locationId,
        type: costs.type,
        total: sql<number>`sum(${costs.amount})`,
      })
      .from(costs)
      .where(inArray(costs.locationId, locationIds))
      .groupBy(costs.locationId, costs.type);

      const breakdown: Record<number, { location: string; material: number; labor: number; operation: number; total: number }> = {};
      for (const locId of locationIds) {
        breakdown[locId] = { location: locationMap.get(locId) || "Unknown", material: 0, labor: 0, operation: 0, total: 0 };
      }
      for (const row of locCostData) {
        const entry = breakdown[row.locationId];
        if (entry) {
          if (row.type === "material") entry.material = Number(row.total) || 0;
          if (row.type === "labor") entry.labor = Number(row.total) || 0;
          if (row.type === "operation") entry.operation = Number(row.total) || 0;
          entry.total += Number(row.total) || 0;
        }
      }
      locationBreakdown = Object.values(breakdown);
    }
  }

  if (warehouseId) {
    for (const mc of materialData) {
      const [inQty] = await db.select({
        total: sql<number>`coalesce(sum(${deliveries.quantity}), 0)`,
      })
      .from(deliveries)
      .where(and(eq(deliveries.toLocationId, warehouseId), eq(deliveries.materialClassId, mc.id)));

      const [outQty] = await db.select({
        total: sql<number>`coalesce(sum(${materialIssues.quantity}), 0)`,
      })
      .from(materialIssues)
      .where(and(eq(materialIssues.fromLocationId, warehouseId), eq(materialIssues.materialClassId, mc.id)));

      const [adjQty] = await db.select({
        total: sql<number>`coalesce(sum(${stockAdjustments.quantityDelta}), 0)`,
      })
      .from(stockAdjustments)
      .where(and(eq(stockAdjustments.locationId, warehouseId), eq(stockAdjustments.materialClassId, mc.id)));

      const stock = (Number(inQty?.total) || 0) - (Number(outQty?.total) || 0) + (Number(adjQty?.total) || 0);
      if (stock !== 0 || Number(inQty?.total) || Number(outQty?.total)) {
        inventory.push({ materialClass: mc.code, stock });
      }
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex gap-4 items-center">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Project</label>
          <select
            className="border rounded px-3 py-2 min-w-[200px]"
            onChange={(e) => {
              const url = new URL(window.location.href);
              if (e.target.value) {
                url.searchParams.set("projectId", e.target.value);
              } else {
                url.searchParams.delete("projectId");
              }
              window.location.href = url.toString();
            }}
            defaultValue={projectId || ""}
          >
            <option value="">Select Project</option>
            {allProjects.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Warehouse</label>
          <select
            className="border rounded px-3 py-2 min-w-[200px]"
            onChange={(e) => {
              const url = new URL(window.location.href);
              if (e.target.value) {
                url.searchParams.set("warehouseId", e.target.value);
              } else {
                url.searchParams.delete("warehouseId");
              }
              window.location.href = url.toString();
            }}
            defaultValue={warehouseId || ""}
          >
            <option value="">Select Warehouse</option>
            {warehouses.map((w) => (
              <option key={w.id} value={w.id}>{w.name}</option>
            ))}
          </select>
        </div>
      </div>

      {projectId && (
        <>
          <div className="bg-white rounded-lg border p-4">
            <h2 className="text-lg font-semibold mb-3">Cost Summary</h2>
            <div className="grid grid-cols-4 gap-4">
              <div className="bg-blue-50 rounded p-3">
                <div className="text-sm text-gray-600">Material</div>
                <div className="text-xl font-bold text-blue-700">{(costSummary.material).toLocaleString()}</div>
              </div>
              <div className="bg-green-50 rounded p-3">
                <div className="text-sm text-gray-600">Labor</div>
                <div className="text-xl font-bold text-green-700">{(costSummary.labor).toLocaleString()}</div>
              </div>
              <div className="bg-yellow-50 rounded p-3">
                <div className="text-sm text-gray-600">Operation</div>
                <div className="text-xl font-bold text-yellow-700">{(costSummary.operation).toLocaleString()}</div>
              </div>
              <div className="bg-gray-50 rounded p-3">
                <div className="text-sm text-gray-600">Total</div>
                <div className="text-xl font-bold text-gray-700">{(costSummary.total).toLocaleString()}</div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg border p-4">
            <h2 className="text-lg font-semibold mb-3">Location Breakdown</h2>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2">Location</th>
                  <th className="text-right py-2">Material</th>
                  <th className="text-right py-2">Labor</th>
                  <th className="text-right py-2">Operation</th>
                  <th className="text-right py-2">Total</th>
                </tr>
              </thead>
              <tbody>
                {locationBreakdown.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-4 text-center text-gray-500">No locations assigned to project</td>
                  </tr>
                ) : (
                  locationBreakdown.map((row) => (
                    <tr key={row.location} className="border-b">
                      <td className="py-2">{row.location}</td>
                      <td className="text-right">{row.material.toLocaleString()}</td>
                      <td className="text-right">{row.labor.toLocaleString()}</td>
                      <td className="text-right">{row.operation.toLocaleString()}</td>
                      <td className="text-right font-medium">{row.total.toLocaleString()}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {warehouseId && (
        <div className="bg-white rounded-lg border p-4">
          <h2 className="text-lg font-semibold mb-3">Inventory Snapshot</h2>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b">
                <th className="text-left py-2">Material</th>
                <th className="text-right py-2">Stock</th>
              </tr>
            </thead>
            <tbody>
              {inventory.length === 0 ? (
                <tr>
                  <td colSpan={2} className="py-4 text-center text-gray-500">No inventory data</td>
                </tr>
              ) : (
                inventory.map((row) => (
                  <tr key={row.materialClass} className="border-b">
                    <td className="py-2">{row.materialClass}</td>
                    <td className="text-right font-medium">{row.stock.toLocaleString()}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {!projectId && !warehouseId && (
        <div className="text-center py-12 text-gray-500">
          Select a project or warehouse to view data
        </div>
      )}
    </div>
  );
}
