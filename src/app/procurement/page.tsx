"use client";

import { useState, useEffect } from "react";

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

  const [form, setForm] = useState({
    date: new Date().toISOString().split("T")[0],
    materialClassId: "",
    quantity: "",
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    
    const res = await fetch("/api/deliveries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        date: form.date,
        materialClassId: parseInt(form.materialClassId),
        quantity: parseFloat(form.quantity),
        toLocationId: parseInt(form.toLocationId),
        reference: form.reference || null,
        notes: form.notes || null,
      }),
    });

    if (res.ok) {
      const newDelivery = await res.json();
      const mc = materialClasses.find(m => m.id === parseInt(form.materialClassId));
      const wh = warehouses.find(w => w.id === parseInt(form.toLocationId));
      setDeliveries([...deliveries, { ...newDelivery, materialClass: mc, toLocation: wh }]);
      setForm({
        date: new Date().toISOString().split("T")[0],
        materialClassId: "",
        quantity: "",
        toLocationId: "",
        reference: "",
        notes: "",
      });
    }
    setSubmitting(false);
  };

  if (loading) return <div className="p-4">Loading...</div>;

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg border p-4">
        <h2 className="text-lg font-semibold mb-4">Deliveries (IN)</h2>
        <form onSubmit={handleSubmit} className="grid grid-cols-6 gap-3 mb-4">
          <div>
            <label className="block text-xs text-gray-600 mb-1">Date</label>
            <input
              type="date"
              required
              className="border rounded px-2 py-1 w-full text-sm"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
            />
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
                <option key={mc.id} value={mc.id}>{mc.code}</option>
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
              className="bg-blue-600 text-white px-4 py-1 rounded text-sm hover:bg-blue-700 disabled:opacity-50"
            >
              {submitting ? "Saving..." : "Add"}
            </button>
          </div>
        </form>

        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-gray-50">
              <th className="text-left py-2 px-2">Date</th>
              <th className="text-left py-2 px-2">Material</th>
              <th className="text-right py-2 px-2">Qty</th>
              <th className="text-left py-2 px-2">Warehouse</th>
              <th className="text-left py-2 px-2">Reference</th>
            </tr>
          </thead>
          <tbody>
            {deliveries.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-4 text-center text-gray-500">No deliveries</td>
              </tr>
            ) : (
              deliveries.slice().reverse().map((d) => (
                <tr key={d.id} className="border-b">
                  <td className="py-2 px-2">{new Date(d.date).toLocaleDateString()}</td>
                  <td className="py-2 px-2">{d.materialClass?.code || d.materialClassId}</td>
                  <td className="text-right py-2 px-2">{d.quantity}</td>
                  <td className="py-2 px-2">{d.toLocation?.name || d.toLocationId}</td>
                  <td className="py-2 px-2 text-gray-500">{d.reference || "-"}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
