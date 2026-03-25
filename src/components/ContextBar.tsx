"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";

interface Project {
  id: number;
  name: string;
}

interface Location {
  id: number;
  name: string;
  type: string;
}

interface ContextBarProps {
  projects: Project[];
  locations: Location[];
}

export function ContextBar({ projects, locations }: ContextBarProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  const selectedProject = searchParams.get("projectId") || "";
  const selectedLocation = searchParams.get("locationId") || "";

  const handleProjectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const url = new URL(window.location.href);
    if (e.target.value) {
      url.searchParams.set("projectId", e.target.value);
    } else {
      url.searchParams.delete("projectId");
    }
    router.push(url.toString());
  };

  const handleLocationChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const url = new URL(window.location.href);
    if (e.target.value) {
      url.searchParams.set("locationId", e.target.value);
    } else {
      url.searchParams.delete("locationId");
    }
    router.push(url.toString());
  };

  return (
    <div className="bg-blue-50 border-b border-blue-200 px-4 py-2 flex gap-6 items-center text-sm">
      <div className="flex items-center gap-2">
        <span className="text-blue-700 font-medium">Project:</span>
        <select
          value={selectedProject}
          onChange={handleProjectChange}
          className="border border-blue-300 rounded px-2 py-1 bg-white min-w-[150px]"
        >
          <option value="">Select Project</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-blue-700 font-medium">Location:</span>
        <select
          value={selectedLocation}
          onChange={handleLocationChange}
          className="border border-blue-300 rounded px-2 py-1 bg-white min-w-[150px]"
        >
          <option value="">Select Location</option>
          {locations.map((l) => (
            <option key={l.id} value={l.id}>{l.name} ({l.type})</option>
          ))}
        </select>
      </div>
    </div>
  );
}
