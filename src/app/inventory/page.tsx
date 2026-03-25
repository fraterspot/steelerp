"use client";

import { useState, useEffect } from "react";

interface MaterialClass {
  id: number;
  code: string;
  name: string;
  unit: string;
}

interface Location {
  id: number;
  name: string;
  type: string;
}

interface StockItem {
  materialClass: string;
  stock: number;
  in: number;
  out: number;
  adjustment: number;
}

interface MaterialIssue {
  id: number;
  date: string;
  materialClassId: number;
  quantity: number;
  fromLocationId: number;
  toLocationId: number;
  notes: string | null;
}

interface StockAdjustment {
  id: number;
  date: string;
  materialClassId: number;
  locationId: number;
  quantityDelta: number;
  referenceNote: string;
}

export default function InventoryPage() {
  const [materialClasses, setMaterialClasses] = useState<MaterialClass[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [warehouses, setWarehouses] = useState<Location[]>([]);
  const [nonWarehouses, setNonWarehouses] = useState<Location[]>([]);
  const [stockData, setStockData] = useState<StockItem[]>([]);
  const [issues, setIssues] = useState<MaterialIssue[]>([]);
  const [adjustments, setAdjustments] = useState<StockAdjustment[]>([]);
  const [selectedWarehouse, setSelectedWarehouse] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<"stock" | "issue" | "adjustment">("stock");
  const [loading, setLoading] = useState(true);

  const [issueForm, setIssueForm] = useState({
    date: new Date().toISOString().split("T")[0],
    materialClassId: "",
    quantity: "",
    fromLocationId: "",
    toLocationId: "",
    notes: "",
  });

  const [adjustmentForm, setAdjustmentForm] = useState({
    date: new Date().toISOString().split("T")[0],
    materialClassId: "",
    locationId: "",
    quantityDelta: "",
    referenceNote: "",
  });

  useEffect(() => {
    Promise.all([
      fetch("/api/material-classes").then(r => r.json()),
      fetch("/api/locations").then(r => r.json()),
      fetch("/api/material-issues").then(r => r.json()),
      fetch("/api/stock-adjustments").then(r => r.json()),
    ]).then(([mc, l, mi, sa]) => {
      setMaterialClasses(mc);
      setLocations(l);
      setWarehouses((l as Location[]).filter(loc => loc.type === "warehouse"));
      setNonWarehouses((l as Location[]).filter(loc => loc.type !== "warehouse"));
      setIssues(mi);
      setAdjustments(sa);
      if ((l as Location[]).length > 0) {
        const defaultWh = (l as Location[]).find(loc => loc.type === "warehouse");
        if (defaultWh) setSelectedWarehouse(defaultWh.id);
      }
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    if (selectedWarehouse) {
      fetch(`/api/dashboard/inventory?locationId=${selectedWarehouse}`)
        .then(r => r.json())
        .then(data => setStockData(data))
        .catch(() => setStockData([]));
    }
  }, [selectedWarehouse]);

  const handleIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch("/api/material-issues", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        date: issueForm.date,
        materialClassId: parseInt(issueForm.materialClassId),
        quantity: parseFloat(issueForm.quantity),
        fromLocationId: parseInt(issueForm.fromLocationId),
        toLocationId: parseInt(issueForm.toLocationId),
        notes: issueForm.notes || null,
      }),
    });
    const [mi, inv] = await Promise.all([
      fetch("/api/material-issues").then(r => r.json()),
      fetch(`/api/dashboard/inventory?locationId=${selectedWarehouse}`).then(r => r.json()),
    ]);
    setIssues(mi);
    setStockData(inv);
    setIssueForm({
      date: new Date().toISOString().split("T")[0],
      materialClassId: "",
      quantity: "",
      fromLocationId: "",
      toLocationId: "",
      notes: "",
    });
  };

  const handleAdjustment = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch("/api/stock-adjustments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        date: adjustmentForm.date,
        materialClassId: parseInt(adjustmentForm.materialClassId),
        locationId: parseInt(adjustmentForm.locationId),
        quantityDelta: parseFloat(adjustmentForm.quantityDelta),
        referenceNote: adjustmentForm.referenceNote,
      }),
    });
    const [sa, inv] = await Promise.all([
      fetch("/api/stock-adjustments").then(r => r.json()),
      fetch(`/api/dashboard/inventory?locationId=${selectedWarehouse}`).then(r => r.json()),
    ]);
    setAdjustments(sa);
    setStockData(inv);
    setAdjustmentForm({
      date: new Date().toISOString().split("T")[0],
      materialClassId: "",
      locationId: "",
      quantityDelta: "",
      referenceNote: "",
    });
  };

  const handleExport = (type: string) => {
    if (type === "inventory-ledger" && selectedWarehouse) {
      window.open(`/api/export/inventory-ledger?locationId=${selectedWarehouse}`, "_blank");
    }
  };

  const [exportMenuOpen, setExportMenuOpen] = useState(false);

  if (loading) return <div className="p-4">Loading...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-start">
        <div className="flex gap-4 items-center">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Warehouse</label>
            <select
              className="border rounded px-3 py-2 min-w-[200px]"
              value={selectedWarehouse || ""}
              onChange={(e) => setSelectedWarehouse(parseInt(e.target.value) || null)}
            >
              <option value="">Select Warehouse</option>
              {warehouses.map((w) => (
              <option key={w.id} value={w.id}>{w.name}</option>
            ))}
          </select>
        </div>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setActiveTab("stock")}
            className={`px-3 py-1 rounded text-sm ${activeTab === "stock" ? "bg-blue-600 text-white" : "bg-gray-100"}`}
          >
            Stock
          </button>
          <button
            onClick={() => setActiveTab("issue")}
            className={`px-3 py-1 rounded text-sm ${activeTab === "issue" ? "bg-blue-600 text-white" : "bg-gray-100"}`}
          >
            Issue
          </button>
          <button
            onClick={() => setActiveTab("adjustment")}
            className={`px-3 py-1 rounded text-sm ${activeTab === "adjustment" ? "bg-blue-600 text-white" : "bg-gray-100"}`}
          >
            Adjustment
          </button>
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
              <button onClick={() => { handleExport("inventory-ledger"); setExportMenuOpen(false); }} className="block w-full text-left px-3 py-2 text-sm hover:bg-gray-100" disabled={!selectedWarehouse}>
                Inventory Ledger {selectedWarehouse ? "" : "(select warehouse)"}
              </button>
            </div>
          )}
        </div>
      </div>

      {activeTab === "stock" && selectedWarehouse && (
        <div className="bg-white rounded-lg border p-4">
          <h2 className="text-lg font-semibold mb-3">Stock Table</h2>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-gray-50">
                <th className="text-left py-2 px-2">Material</th>
                <th className="text-right py-2 px-2">In</th>
                <th className="text-right py-2 px-2">Out</th>
                <th className="text-right py-2 px-2">Adjustment</th>
                <th className="text-right py-2 px-2">Stock</th>
              </tr>
            </thead>
            <tbody>
              {stockData.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-4 text-center text-gray-500">No stock data</td>
                </tr>
              ) : (
                stockData.map((item) => (
                  <tr key={item.materialClass} className="border-b">
                    <td className="py-2 px-2">{item.materialClass}</td>
                    <td className="text-right py-2 px-2">{item.in}</td>
                    <td className="text-right py-2 px-2">{item.out}</td>
                    <td className="text-right py-2 px-2">{item.adjustment}</td>
                    <td className="text-right py-2 px-2 font-medium">{item.stock}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === "issue" && (
        <div className="bg-white rounded-lg border p-4">
          <h2 className="text-lg font-semibold mb-4">Issue Material (OUT)</h2>
          <form onSubmit={handleIssue} className="grid grid-cols-6 gap-3 mb-4">
            <div>
              <label className="block text-xs text-gray-600 mb-1">Date</label>
              <input
                type="date"
                required
                className="border rounded px-2 py-1 w-full text-sm"
                value={issueForm.date}
                onChange={(e) => setIssueForm({ ...issueForm, date: e.target.value })}
              />
              <div className="flex gap-1 mt-1">
                <button type="button" onClick={() => setIssueForm({...issueForm, date: new Date().toISOString().split("T")[0]})} className="text-xs bg-gray-100 px-1.5 py-0.5 rounded hover:bg-gray-200">Today</button>
                <button type="button" onClick={() => { const d = new Date(); d.setDate(d.getDate()-1); setIssueForm({...issueForm, date: d.toISOString().split("T")[0]}); }} className="text-xs bg-gray-100 px-1.5 py-0.5 rounded hover:bg-gray-200">Yesterday</button>
              </div>
            </div>
            <div>
              <label className="block text-xs text-gray-600 mb-1">Material</label>
              <select
                required
                className="border rounded px-2 py-1 w-full text-sm"
                value={issueForm.materialClassId}
                onChange={(e) => setIssueForm({ ...issueForm, materialClassId: e.target.value, quantity: "" })}
              >
                <option value="">Select</option>
                {materialClasses.map((mc) => (
                  <option key={mc.id} value={mc.id}>{mc.code} — {mc.name}</option>
                ))}
              </select>
              {issueForm.materialClassId && issueForm.fromLocationId && (
                <div className="text-xs mt-1 text-gray-600">
                  Available: <span className="font-medium">
                    {stockData.find(s => s.materialClass === materialClasses.find(m => m.id === parseInt(issueForm.materialClassId))?.code)?.stock || 0}
                  </span> {materialClasses.find(m => m.id === parseInt(issueForm.materialClassId))?.unit}
                </div>
              )}
            </div>
            <div>
              <label className="block text-xs text-gray-600 mb-1">Quantity</label>
              <input
                type="number"
                step="any"
                required
                min="0"
                className="border rounded px-2 py-1 w-full text-sm"
                value={issueForm.quantity}
                onChange={(e) => setIssueForm({ ...issueForm, quantity: e.target.value })}
              />
              {issueForm.materialClassId && issueForm.fromLocationId && issueForm.quantity && (() => {
                const mc = materialClasses.find(m => m.id === parseInt(issueForm.materialClassId));
                const available = stockData.find(s => s.materialClass === mc?.code)?.stock || 0;
                if (parseFloat(issueForm.quantity) > available) {
                  return <div className="text-xs mt-1 text-amber-600">⚠ Exceeds available stock</div>;
                }
                return null;
              })()}
            </div>
            <div>
              <label className="block text-xs text-gray-600 mb-1">From Warehouse</label>
              <select
                required
                className="border rounded px-2 py-1 w-full text-sm"
                value={issueForm.fromLocationId}
                onChange={(e) => setIssueForm({ ...issueForm, fromLocationId: e.target.value })}
              >
                <option value="">Select</option>
                {warehouses.map((w) => (
                  <option key={w.id} value={w.id}>{w.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-gray-600 mb-1">To Location</label>
              <select
                required
                className="border rounded px-2 py-1 w-full text-sm"
                value={issueForm.toLocationId}
                onChange={(e) => setIssueForm({ ...issueForm, toLocationId: e.target.value })}
              >
                <option value="">Select</option>
                {nonWarehouses.map((w) => (
                  <option key={w.id} value={w.id}>{w.name} ({w.type})</option>
                ))}
              </select>
            </div>
            <div className="flex items-end">
              <button
                type="submit"
                className="bg-blue-600 text-white px-4 py-1 rounded text-sm hover:bg-blue-700"
              >
                Issue
              </button>
            </div>
          </form>

          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-gray-50">
                <th className="text-left py-2 px-2">Date</th>
                <th className="text-left py-2 px-2">Material</th>
                <th className="text-right py-2 px-2">Qty</th>
                <th className="text-left py-2 px-2">From</th>
                <th className="text-left py-2 px-2">To</th>
              </tr>
            </thead>
            <tbody>
              {issues.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-4 text-center text-gray-500">No issues</td>
                </tr>
              ) : (
                issues.slice().reverse().slice(0, 10).map((issue) => (
                  <tr key={issue.id} className="border-b">
                    <td className="py-2 px-2">{new Date(issue.date).toLocaleDateString()}</td>
                    <td className="py-2 px-2">{issue.materialClassId}</td>
                    <td className="text-right py-2 px-2">{issue.quantity}</td>
                    <td className="py-2 px-2">{issue.fromLocationId}</td>
                    <td className="py-2 px-2">{issue.toLocationId}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === "adjustment" && (
        <div className="bg-white rounded-lg border p-4">
          <h2 className="text-lg font-semibold mb-4">Stock Adjustment (Opname)</h2>
          <form onSubmit={handleAdjustment} className="grid grid-cols-6 gap-3 mb-4">
            <div>
              <label className="block text-xs text-gray-600 mb-1">Date</label>
              <input
                type="date"
                required
                className="border rounded px-2 py-1 w-full text-sm"
                value={adjustmentForm.date}
                onChange={(e) => setAdjustmentForm({ ...adjustmentForm, date: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs text-gray-600 mb-1">Material</label>
              <select
                required
                className="border rounded px-2 py-1 w-full text-sm"
                value={adjustmentForm.materialClassId}
                onChange={(e) => setAdjustmentForm({ ...adjustmentForm, materialClassId: e.target.value })}
              >
                <option value="">Select</option>
                {materialClasses.map((mc) => (
                  <option key={mc.id} value={mc.id}>{mc.code}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-gray-600 mb-1">Warehouse</label>
              <select
                required
                className="border rounded px-2 py-1 w-full text-sm"
                value={adjustmentForm.locationId}
                onChange={(e) => setAdjustmentForm({ ...adjustmentForm, locationId: e.target.value })}
              >
                <option value="">Select</option>
                {warehouses.map((w) => (
                  <option key={w.id} value={w.id}>{w.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-gray-600 mb-1">Quantity (+/-)</label>
              <input
                type="number"
                step="any"
                required
                className="border rounded px-2 py-1 w-full text-sm"
                value={adjustmentForm.quantityDelta}
                onChange={(e) => setAdjustmentForm({ ...adjustmentForm, quantityDelta: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs text-gray-600 mb-1">Note (Required)</label>
              <input
                type="text"
                required
                className="border rounded px-2 py-1 w-full text-sm"
                value={adjustmentForm.referenceNote}
                onChange={(e) => setAdjustmentForm({ ...adjustmentForm, referenceNote: e.target.value })}
                placeholder="Stock count reason"
              />
            </div>
            <div className="flex items-end">
              <button
                type="submit"
                className="bg-blue-600 text-white px-4 py-1 rounded text-sm hover:bg-blue-700"
              >
                Adjust
              </button>
            </div>
          </form>

          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-gray-50">
                <th className="text-left py-2 px-2">Date</th>
                <th className="text-left py-2 px-2">Material</th>
                <th className="text-right py-2 px-2">Delta</th>
                <th className="text-left py-2 px-2">Note</th>
              </tr>
            </thead>
            <tbody>
              {adjustments.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-4 text-center text-gray-500">No adjustments</td>
                </tr>
              ) : (
                adjustments.slice().reverse().slice(0, 10).map((adj) => (
                  <tr key={adj.id} className="border-b">
                    <td className="py-2 px-2">{new Date(adj.date).toLocaleDateString()}</td>
                    <td className="py-2 px-2">{adj.materialClassId}</td>
                    <td className="text-right py-2 px-2">{adj.quantityDelta}</td>
                    <td className="py-2 px-2">{adj.referenceNote}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
