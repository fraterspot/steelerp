"use client";

import { useState, useEffect } from "react";

interface Project {
  id: number;
  name: string;
}

interface Location {
  id: number;
  name: string;
  type: string;
}

interface CostSummary {
  material: number;
  labor: number;
  operation: number;
  total: number;
}

interface LocationBreakdown {
  location: string;
  material: number;
  labor: number;
  operation: number;
  total: number;
}

interface InventoryItem {
  materialClass: string;
  stock: number;
}

export default function DashboardPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [warehouses, setWarehouses] = useState<Location[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(null);
  const [selectedWarehouseId, setSelectedWarehouseId] = useState<number | null>(null);
  const [costSummary, setCostSummary] = useState<CostSummary>({ material: 0, labor: 0, operation: 0, total: 0 });
  const [locationBreakdown, setLocationBreakdown] = useState<LocationBreakdown[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/api/projects").then(r => r.json()),
      fetch("/api/locations").then(r => r.json()),
    ]).then(([p, l]) => {
      setProjects(p);
      setWarehouses((l as Location[]).filter(loc => loc.type === "warehouse"));
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    if (!selectedProjectId) return;
    
    Promise.all([
      fetch(`/api/dashboard/project-cost?projectId=${selectedProjectId}`).then(r => r.json()),
      fetch(`/api/dashboard/location-cost?projectId=${selectedProjectId}`).then(r => r.json()),
    ]).then(([costData, breakdownData]) => {
      if (!costData.error) setCostSummary(costData);
      if (!breakdownData.error) setLocationBreakdown(breakdownData);
    });
  }, [selectedProjectId]);

  useEffect(() => {
    if (!selectedWarehouseId) return;
    
    fetch(`/api/dashboard/inventory?locationId=${selectedWarehouseId}`)
      .then(r => r.json())
      .then(data => {
        if (!data.error) setInventory(data);
      });
  }, [selectedWarehouseId]);

  const handleProjectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    setSelectedProjectId(val ? parseInt(val) : null);
  };

  const handleWarehouseChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    setSelectedWarehouseId(val ? parseInt(val) : null);
  };

  const handleExport = (type: string) => {
    let url = "";
    if (type === "project-ledger" && selectedProjectId) {
      url = `/api/export/project-ledger?projectId=${selectedProjectId}`;
    } else if (type === "material-flow" && selectedProjectId) {
      url = `/api/export/material-flow?projectId=${selectedProjectId}`;
    } else if (type === "cashflow") {
      url = "/api/export/cashflow";
    } else if (type === "inventory-ledger" && selectedWarehouseId) {
      url = `/api/export/inventory-ledger?locationId=${selectedWarehouseId}`;
    }
    if (url) window.open(url, "_blank");
  };

  const [exportMenuOpen, setExportMenuOpen] = useState(false);

  if (loading) return <div className="p-4">Loading...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-start">
        <div className="flex gap-4 items-center">
          <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Project</label>
          <select
            className="border rounded px-3 py-2 min-w-[200px]"
            onChange={handleProjectChange}
            value={selectedProjectId || ""}
          >
            <option value="">Select Project</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Warehouse</label>
          <select
            className="border rounded px-3 py-2 min-w-[200px]"
            onChange={handleWarehouseChange}
            value={selectedWarehouseId || ""}
          >
            <option value="">Select Warehouse</option>
            {warehouses.map((w) => (
              <option key={w.id} value={w.id}>{w.name}</option>
            ))}
          </select>
        </div>
        </div>
        <div className="relative">
          <button
            onClick={() => setExportMenuOpen(!exportMenuOpen)}
            className="bg-green-600 text-white px-3 py-2 rounded text-sm hover:bg-green-700 flex items-center gap-1"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            Export
          </button>
          {exportMenuOpen && (
            <div className="absolute right-0 mt-1 bg-white border rounded shadow-lg z-10 min-w-[180px]">
              <button onClick={() => { handleExport("project-ledger"); setExportMenuOpen(false); }} className="block w-full text-left px-3 py-2 text-sm hover:bg-gray-100" disabled={!selectedProjectId}>
                Project Ledger {selectedProjectId ? "" : "(select project)"}
              </button>
              <button onClick={() => { handleExport("material-flow"); setExportMenuOpen(false); }} className="block w-full text-left px-3 py-2 text-sm hover:bg-gray-100" disabled={!selectedProjectId}>
                Material Flow {selectedProjectId ? "" : "(select project)"}
              </button>
              <button onClick={() => { handleExport("inventory-ledger"); setExportMenuOpen(false); }} className="block w-full text-left px-3 py-2 text-sm hover:bg-gray-100" disabled={!selectedWarehouseId}>
                Inventory Ledger {selectedWarehouseId ? "" : "(select warehouse)"}
              </button>
              <button onClick={() => { handleExport("cashflow"); setExportMenuOpen(false); }} className="block w-full text-left px-3 py-2 text-sm hover:bg-gray-100">
                Cashflow
              </button>
            </div>
          )}
        </div>
      </div>

      {selectedProjectId && (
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

      {selectedWarehouseId && (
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

      {!selectedProjectId && !selectedWarehouseId && (
        <div className="text-center py-12 text-gray-500">
          <p className="mb-2">No data to display.</p>
          <p className="text-sm">Select a project or warehouse to view data, or start by adding a delivery or cost in the respective pages.</p>
        </div>
      )}

      <div className="bg-white rounded-lg border p-4 mt-6">
        <h3 className="text-sm font-semibold text-gray-600 mb-3">Recent Activity</h3>
        <div className="text-sm text-gray-500">
          Activity tracking requires page visits. Recent entries will appear here as you use the system.
        </div>
      </div>
    </div>
  );
}
