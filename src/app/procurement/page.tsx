"use client";

import { useState, useEffect } from "react";
import { ExportButton } from "@/components/ExportButton";

interface Delivery {
  id: number;
  date: string;
  materialClassId: number;
  quantity: number;
  unitPrice: number | null;
  toLocationId: number;
  reference: string | null;
  notes: string | null;
  materialClass?: { code: string };
  toLocation?: { name: string };
}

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

export default function ProcurementPage() {
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [materialClasses, setMaterialClasses] = useState<MaterialClass[]>([]);
  const [warehouses, setWarehouses] = useState<Location[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    date: new Date().toISOString().split("T")[0],
    materialClassId: "",
    quantity: "",
    unitPrice: "",
    toLocationId: "",
    reference: "",
    notes: "",
  });

  useEffect(() => {
    Promise.all([
      fetch("/api/deliveries").then(r => r.json()),
      fetch("/api/material-classes").then(r => r.json()),
      fetch("/api/locations").then(r => r.json()),
    ]).then(([d, mc, l]) => {
      setDeliveries(d);
      setMaterialClasses(mc);
      setWarehouses((l as Location[]).filter(loc => loc.type === "warehouse"));
      setLoading(false);
    });
  }, []);

  const setDateToday = () => setForm({ ...form, date: new Date().toISOString().split("T")[0] });
  const setDateYesterday = () => {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    setForm({ ...form, date: d.toISOString().split("T")[0] });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    
    const res = await fetch("/api/deliveries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        date: form.date,
        materialClassId: parseInt(form.materialClassId),
        quantity: parseFloat(form.quantity),
        unitPrice: parseFloat(form.unitPrice),
        toLocationId: parseInt(form.toLocationId),
        reference: form.reference || null,
        notes: form.notes || null,
      }),
    });

    if (res.ok) {
      const newDelivery = await res.json();
      const mc = materialClasses.find(m => m.id === parseInt(form.materialClassId));
      const wh = warehouses.find(w => w.id === parseInt(form.toLocationId));
      setDeliveries([{ ...newDelivery, materialClass: mc, toLocation: wh }, ...deliveries]);
      setForm({
        date: new Date().toISOString().split("T")[0],
        materialClassId: "",
        quantity: "",
        unitPrice: "",
        toLocationId: "",
        reference: "",
        notes: "",
      });
    } else {
      const err = await res.json();
      setError(err.error || "Failed to create delivery");
    }
    setSubmitting(false);
  };

  const filteredMaterials = form.materialClassId 
    ? materialClasses.filter(m => m.id === parseInt(form.materialClassId))
    : [];

  if (loading) return <div className="p-4">Loading...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-800">Procurement</h1>
        <ExportButton endpoint="inventory-ledger" params={{ locationId: warehouses[0]?.id || 0 }} />
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2 rounded">
          {error}
        </div>
      )}

      <div className="bg-white rounded-lg border p-4">
        <h2 className="text-lg font-semibold mb-4">Deliveries (IN)</h2>
        <form onSubmit={handleSubmit} className="grid grid-cols-7 gap-3 mb-4">
          <div>
            <label className="block text-xs text-gray-600 mb-1">Date</label>
            <div className="flex gap-1">
              <input
                type="date"
                required
                className="border rounded px-2 py-1 w-full text-sm"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
              />
            </div>
            <div className="flex gap-1 mt-1">
              <button type="button" onClick={setDateToday} className="text-xs bg-gray-100 px-2 py-1 rounded hover:bg-gray-200">Today</button>
              <button type="button" onClick={setDateYesterday} className="text-xs bg-gray-100 px-2 py-1 rounded hover:bg-gray-200">Yesterday</button>
            </div>
          </div>
          <div>
            <label className="block text-xs text-gray-600 mb-1">Material</label>
            <select
              required
              className="border rounded px-2 py-1 w-full text-sm"
              value={form.materialClassId}
              onChange={(e) => setForm({ ...form, materialClassId: e.target.value })}
            >
              <option value="">Select</option>
              {materialClasses.map((mc) => (
                <option key={mc.id} value={mc.id}>{mc.code} — {mc.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-gray-600 mb-1">Quantity</label>
            <input
              type="number"
              step="any"
              required
              min="0"
              className="border rounded px-2 py-1 w-full text-sm"
              value={form.quantity}
              onChange={(e) => setForm({ ...form, quantity: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-xs text-gray-600 mb-1">Unit Price</label>
            <input
              type="number"
              step="any"
              required
              min="0"
              className="border rounded px-2 py-1 w-full text-sm"
              value={form.unitPrice}
              onChange={(e) => setForm({ ...form, unitPrice: e.target.value })}
              placeholder="0"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-600 mb-1">Warehouse</label>
            <select
              required
              className="border rounded px-2 py-1 w-full text-sm"
              value={form.toLocationId}
              onChange={(e) => setForm({ ...form, toLocationId: e.target.value })}
            >
              <option value="">Select</option>
              {warehouses.map((w) => (
                <option key={w.id} value={w.id}>{w.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-gray-600 mb-1">Reference</label>
            <input
              type="text"
              className="border rounded px-2 py-1 w-full text-sm"
              value={form.reference}
              onChange={(e) => setForm({ ...form, reference: e.target.value })}
              placeholder="INV-001"
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={submitting}
              className="bg-blue-600 text-white px-4 py-1 rounded text-sm hover:bg-blue-700 disabled:opacity-50 w-full"
            >
              {submitting ? "Saving..." : "Add"}
            </button>
          </div>
        </form>

        {deliveries.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <p className="mb-2">No deliveries yet.</p>
            <p className="text-sm">Start by adding a delivery to a warehouse.</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-gray-50">
                <th className="text-left py-2 px-2">Date</th>
                <th className="text-left py-2 px-2">Material</th>
                <th className="text-right py-2 px-2">Qty</th>
                <th className="text-right py-2 px-2">Unit Price</th>
                <th className="text-left py-2 px-2">Warehouse</th>
                <th className="text-left py-2 px-2">Reference</th>
              </tr>
            </thead>
            <tbody>
              {deliveries.map((d) => (
                <tr key={d.id} className="border-b">
                  <td className="py-2 px-2">{new Date(d.date).toLocaleDateString()}</td>
                  <td className="py-2 px-2">{d.materialClass?.code || d.materialClassId}</td>
                  <td className="text-right py-2 px-2">{d.quantity}</td>
                  <td className="text-right py-2 px-2">{d.unitPrice?.toLocaleString() || "-"}</td>
                  <td className="py-2 px-2">{d.toLocation?.name || d.toLocationId}</td>
                  <td className="py-2 px-2 text-gray-500">{d.reference || "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
