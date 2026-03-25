"use client";

import { useState, useEffect } from "react";

interface Cost {
  id: number;
  date: string;
  locationId: number;
  type: string;
  description: string;
  amount: number;
  reference: string | null;
  notes: string | null;
}

interface Location {
  id: number;
  name: string;
  type: string;
}

export default function CostsPage() {
  const [costs, setCosts] = useState<Cost[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState({
    date: new Date().toISOString().split("T")[0],
    locationId: "",
    type: "material",
    description: "",
    amount: "",
    reference: "",
    notes: "",
  });

  useEffect(() => {
    Promise.all([
      fetch("/api/costs").then(r => r.json()),
      fetch("/api/locations").then(r => r.json()),
    ]).then(([c, l]) => {
      setCosts(c);
      setLocations(l as Location[]);
      setLoading(false);
    });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch("/api/costs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        date: form.date,
        locationId: parseInt(form.locationId),
        type: form.type,
        description: form.description,
        amount: parseFloat(form.amount),
        reference: form.reference || null,
        notes: form.notes || null,
      }),
    });
    const newCosts = await fetch("/api/costs").then(r => r.json());
    setCosts(newCosts);
    setForm({
      date: new Date().toISOString().split("T")[0],
      locationId: "",
      type: "material",
      description: "",
      amount: "",
      reference: "",
      notes: "",
    });
  };

  if (loading) return <div className="p-4">Loading...</div>;

  const handleExportCashflow = () => {
    window.open("/api/export/cashflow", "_blank");
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-800">Costs</h1>
        <button onClick={handleExportCashflow} className="bg-green-600 text-white px-3 py-2 rounded text-sm hover:bg-green-700 flex items-center gap-1">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          Export Cashflow
        </button>
      </div>

      <div className="bg-white rounded-lg border p-4">
        <h2 className="text-lg font-semibold mb-4">Input Cost</h2>
        <form onSubmit={handleSubmit} className="grid grid-cols-7 gap-3 mb-4">
          <div>
            <label className="block text-xs text-gray-600 mb-1">Date</label>
            <input
              type="date"
              required
              className="border rounded px-2 py-1 w-full text-sm"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
            />
            <div className="flex gap-1 mt-1">
              <button type="button" onClick={() => setForm({...form, date: new Date().toISOString().split("T")[0]})} className="text-xs bg-gray-100 px-1.5 py-0.5 rounded hover:bg-gray-200">Today</button>
              <button type="button" onClick={() => { const d = new Date(); d.setDate(d.getDate()-1); setForm({...form, date: d.toISOString().split("T")[0]}); }} className="text-xs bg-gray-100 px-1.5 py-0.5 rounded hover:bg-gray-200">Yesterday</button>
            </div>
          </div>
          <div>
            <label className="block text-xs text-gray-600 mb-1">Location</label>
            <select
              required
              className="border rounded px-2 py-1 w-full text-sm"
              value={form.locationId}
              onChange={(e) => setForm({ ...form, locationId: e.target.value })}
            >
              <option value="">Select</option>
              {locations.map((loc) => (
                <option key={loc.id} value={loc.id}>{loc.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-gray-600 mb-1">Type</label>
            <div className="flex gap-2">
              <label className="flex items-center gap-1 text-sm">
                <input type="radio" name="type" value="material" checked={form.type === "material"} onChange={(e) => setForm({ ...form, type: e.target.value })} className="accent-blue-600" />
                <span className="text-blue-600">Material</span>
              </label>
              <label className="flex items-center gap-1 text-sm">
                <input type="radio" name="type" value="labor" checked={form.type === "labor"} onChange={(e) => setForm({ ...form, type: e.target.value })} className="accent-green-600" />
                <span className="text-green-600">Labor</span>
              </label>
              <label className="flex items-center gap-1 text-sm">
                <input type="radio" name="type" value="operation" checked={form.type === "operation"} onChange={(e) => setForm({ ...form, type: e.target.value })} className="accent-yellow-600" />
                <span className="text-yellow-600">Operation</span>
              </label>
            </div>
          </div>
          <div>
            <label className="block text-xs text-gray-600 mb-1">Description</label>
            <input
              type="text"
              required
              className="border rounded px-2 py-1 w-full text-sm"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-xs text-gray-600 mb-1">Amount</label>
            <input
              type="number"
              step="any"
              required
              min="0"
              className="border rounded px-2 py-1 w-full text-sm"
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-xs text-gray-600 mb-1">Reference</label>
            <input
              type="text"
              className="border rounded px-2 py-1 w-full text-sm"
              value={form.reference}
              onChange={(e) => setForm({ ...form, reference: e.target.value })}
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              className="bg-blue-600 text-white px-4 py-1 rounded text-sm hover:bg-blue-700"
            >
              Add
            </button>
          </div>
        </form>

        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-gray-50">
              <th className="text-left py-2 px-2">Date</th>
              <th className="text-left py-2 px-2">Location</th>
              <th className="text-left py-2 px-2">Type</th>
              <th className="text-left py-2 px-2">Description</th>
              <th className="text-right py-2 px-2">Amount</th>
              <th className="text-left py-2 px-2">Ref</th>
            </tr>
          </thead>
          <tbody>
            {costs.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-4 text-center text-gray-500">No costs recorded</td>
              </tr>
            ) : (
              costs.slice().reverse().map((c) => {
                const loc = locations.find(l => l.id === c.locationId);
                return (
                  <tr key={c.id} className="border-b">
                    <td className="py-2 px-2">{new Date(c.date).toLocaleDateString()}</td>
                    <td className="py-2 px-2">{loc?.name || c.locationId}</td>
                    <td className="py-2 px-2">
                      <span className={`px-2 py-0.5 rounded text-xs ${
                        c.type === "material" ? "bg-blue-100 text-blue-700" :
                        c.type === "labor" ? "bg-green-100 text-green-700" :
                        "bg-yellow-100 text-yellow-700"
                      }`}>
                        {c.type}
                      </span>
                    </td>
                    <td className="py-2 px-2">{c.description}</td>
                    <td className="text-right py-2 px-2 font-medium">{c.amount.toLocaleString()}</td>
                    <td className="py-2 px-2 text-gray-500">{c.reference || "-"}</td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
