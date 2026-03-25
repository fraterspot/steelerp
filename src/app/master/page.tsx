"use client";

import { useState, useEffect } from "react";

interface Location {
  id: number;
  name: string;
  type: string;
  notes: string | null;
}

interface MaterialClass {
  id: number;
  code: string;
  name: string;
  unit: string;
}

interface Project {
  id: number;
  name: string;
  startDate: string;
  endDate: string | null;
  notes: string | null;
}

interface ProjectLocation {
  id: number;
  projectId: number;
  locationId: number;
}

export default function MasterPage() {
  const [activeTab, setActiveTab] = useState<"locations" | "materials" | "projects" | "project-locations">("locations");
  const [locations, setLocations] = useState<Location[]>([]);
  const [materialClasses, setMaterialClasses] = useState<MaterialClass[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectLocations, setProjectLocations] = useState<ProjectLocation[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  const [locationForm, setLocationForm] = useState({ name: "", type: "village", notes: "" });
  const [materialForm, setMaterialForm] = useState({ code: "", name: "", unit: "" });
  const [projectForm, setProjectForm] = useState({ name: "", startDate: new Date().toISOString().split("T")[0], endDate: "", notes: "" });
  const [projectLocForm, setProjectLocForm] = useState({ projectId: "", locationId: "" });

  const refetch = () => setRefreshKey(k => k + 1);

  useEffect(() => {
    Promise.all([
      fetch("/api/locations").then(r => r.json()),
      fetch("/api/material-classes").then(r => r.json()),
      fetch("/api/projects").then(r => r.json()),
      fetch("/api/project-locations").then(r => r.json()),
    ]).then(([l, mc, p, pl]) => {
      setLocations(l);
      setMaterialClasses(mc);
      setProjects(p);
      setProjectLocations(pl);
      setLoading(false);
    });
  }, [refreshKey]);

  const handleLocationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch("/api/locations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...locationForm, notes: locationForm.notes || null }),
    });
    setLocationForm({ name: "", type: "village", notes: "" });
    refetch();
  };

  const handleMaterialSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch("/api/material-classes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(materialForm),
    });
    setMaterialForm({ code: "", name: "", unit: "" });
    refetch();
  };

  const handleProjectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch("/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...projectForm,
        endDate: projectForm.endDate || null,
        notes: projectForm.notes || null,
      }),
    });
    setProjectForm({ name: "", startDate: new Date().toISOString().split("T")[0], endDate: "", notes: "" });
    refetch();
  };

  const handleProjectLocSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch("/api/project-locations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        projectId: parseInt(projectLocForm.projectId),
        locationId: parseInt(projectLocForm.locationId),
      }),
    });
    setProjectLocForm({ projectId: "", locationId: "" });
    refetch();
  };

  if (loading) return <div className="p-4">Loading...</div>;

  return (
    <div className="space-y-6">
      <div className="flex gap-2">
        <button onClick={() => setActiveTab("locations")} className={`px-3 py-2 rounded text-sm ${activeTab === "locations" ? "bg-blue-600 text-white" : "bg-gray-100"}`}>Locations</button>
        <button onClick={() => setActiveTab("materials")} className={`px-3 py-2 rounded text-sm ${activeTab === "materials" ? "bg-blue-600 text-white" : "bg-gray-100"}`}>Material Classes</button>
        <button onClick={() => setActiveTab("projects")} className={`px-3 py-2 rounded text-sm ${activeTab === "projects" ? "bg-blue-600 text-white" : "bg-gray-100"}`}>Projects</button>
        <button onClick={() => setActiveTab("project-locations")} className={`px-3 py-2 rounded text-sm ${activeTab === "project-locations" ? "bg-blue-600 text-white" : "bg-gray-100"}`}>Project Locations</button>
      </div>

      {activeTab === "locations" && (
        <div className="bg-white rounded-lg border p-4">
          <h2 className="text-lg font-semibold mb-4">Locations</h2>
          <form onSubmit={handleLocationSubmit} className="flex gap-2 mb-4">
            <input placeholder="Name" required className="border rounded px-2 py-1 text-sm" value={locationForm.name} onChange={(e) => setLocationForm({ ...locationForm, name: e.target.value })} />
            <select required className="border rounded px-2 py-1 text-sm" value={locationForm.type} onChange={(e) => setLocationForm({ ...locationForm, type: e.target.value })}>
              <option value="village">Village</option>
              <option value="warehouse">Warehouse</option>
              <option value="workshop">Workshop</option>
            </select>
            <input placeholder="Notes (optional)" className="border rounded px-2 py-1 text-sm" value={locationForm.notes} onChange={(e) => setLocationForm({ ...locationForm, notes: e.target.value })} />
            <button type="submit" className="bg-blue-600 text-white px-3 py-1 rounded text-sm">Add</button>
          </form>
          <table className="w-full text-sm">
            <thead><tr className="border-b bg-gray-50"><th className="text-left py-2">Name</th><th className="text-left py-2">Type</th><th className="text-left py-2">Notes</th></tr></thead>
            <tbody>
              {locations.length === 0 ? <tr><td colSpan={3} className="py-3 text-center text-gray-500">No locations</td></tr> :
                locations.map(l => (
                  <tr key={l.id} className="border-b"><td className="py-2">{l.name}</td><td className="py-2">{l.type}</td><td className="py-2 text-gray-500">{l.notes || "-"}</td></tr>
                ))
              }
            </tbody>
          </table>
        </div>
      )}

      {activeTab === "materials" && (
        <div className="bg-white rounded-lg border p-4">
          <h2 className="text-lg font-semibold mb-4">Material Classes</h2>
          <form onSubmit={handleMaterialSubmit} className="flex gap-2 mb-4">
            <input placeholder="Code" required className="border rounded px-2 py-1 text-sm w-32" value={materialForm.code} onChange={(e) => setMaterialForm({ ...materialForm, code: e.target.value })} />
            <input placeholder="Name" required className="border rounded px-2 py-1 text-sm flex-1" value={materialForm.name} onChange={(e) => setMaterialForm({ ...materialForm, name: e.target.value })} />
            <input placeholder="Unit" required className="border rounded px-2 py-1 text-sm w-20" value={materialForm.unit} onChange={(e) => setMaterialForm({ ...materialForm, unit: e.target.value })} />
            <button type="submit" className="bg-blue-600 text-white px-3 py-1 rounded text-sm">Add</button>
          </form>
          <table className="w-full text-sm">
            <thead><tr className="border-b bg-gray-50"><th className="text-left py-2">Code</th><th className="text-left py-2">Name</th><th className="text-left py-2">Unit</th></tr></thead>
            <tbody>
              {materialClasses.length === 0 ? <tr><td colSpan={3} className="py-3 text-center text-gray-500">No materials</td></tr> :
                materialClasses.map(m => (
                  <tr key={m.id} className="border-b"><td className="py-2">{m.code}</td><td className="py-2">{m.name}</td><td className="py-2">{m.unit}</td></tr>
                ))
              }
            </tbody>
          </table>
        </div>
      )}

      {activeTab === "projects" && (
        <div className="bg-white rounded-lg border p-4">
          <h2 className="text-lg font-semibold mb-4">Projects</h2>
          <form onSubmit={handleProjectSubmit} className="flex gap-2 mb-4">
            <input placeholder="Project Name" required className="border rounded px-2 py-1 text-sm flex-1" value={projectForm.name} onChange={(e) => setProjectForm({ ...projectForm, name: e.target.value })} />
            <input type="date" required className="border rounded px-2 py-1 text-sm" value={projectForm.startDate} onChange={(e) => setProjectForm({ ...projectForm, startDate: e.target.value })} />
            <input type="date" className="border rounded px-2 py-1 text-sm" value={projectForm.endDate} onChange={(e) => setProjectForm({ ...projectForm, endDate: e.target.value })} />
            <button type="submit" className="bg-blue-600 text-white px-3 py-1 rounded text-sm">Add</button>
          </form>
          <table className="w-full text-sm">
            <thead><tr className="border-b bg-gray-50"><th className="text-left py-2">Name</th><th className="text-left py-2">Start</th><th className="text-left py-2">End</th></tr></thead>
            <tbody>
              {projects.length === 0 ? <tr><td colSpan={3} className="py-3 text-center text-gray-500">No projects</td></tr> :
                projects.map(p => (
                  <tr key={p.id} className="border-b"><td className="py-2">{p.name}</td><td className="py-2">{new Date(p.startDate).toLocaleDateString()}</td><td className="py-2">{p.endDate ? new Date(p.endDate).toLocaleDateString() : "-"}</td></tr>
                ))
              }
            </tbody>
          </table>
        </div>
      )}

      {activeTab === "project-locations" && (
        <div className="bg-white rounded-lg border p-4">
          <h2 className="text-lg font-semibold mb-4">Assign Location to Project</h2>
          <form onSubmit={handleProjectLocSubmit} className="flex gap-2 mb-4">
            <select required className="border rounded px-2 py-1 text-sm" value={projectLocForm.projectId} onChange={(e) => setProjectLocForm({ ...projectLocForm, projectId: e.target.value })}>
              <option value="">Select Project</option>
              {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <select required className="border rounded px-2 py-1 text-sm" value={projectLocForm.locationId} onChange={(e) => setProjectLocForm({ ...projectLocForm, locationId: e.target.value })}>
              <option value="">Select Location</option>
              {locations.map(l => <option key={l.id} value={l.id}>{l.name} ({l.type})</option>)}
            </select>
            <button type="submit" className="bg-blue-600 text-white px-3 py-1 rounded text-sm">Assign</button>
          </form>
          <table className="w-full text-sm">
            <thead><tr className="border-b bg-gray-50"><th className="text-left py-2">Project</th><th className="text-left py-2">Location</th><th className="text-left py-2">Type</th></tr></thead>
            <tbody>
              {projectLocations.length === 0 ? <tr><td colSpan={3} className="py-3 text-center text-gray-500">No assignments</td></tr> :
                projectLocations.map(pl => {
                  const proj = projects.find(p => p.id === pl.projectId);
                  const loc = locations.find(l => l.id === pl.locationId);
                  return (
                    <tr key={pl.id} className="border-b"><td className="py-2">{proj?.name || pl.projectId}</td><td className="py-2">{loc?.name || pl.locationId}</td><td className="py-2">{loc?.type || "-"}</td></tr>
                  );
                })
              }
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
