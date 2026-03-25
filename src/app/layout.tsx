"use client";

import { useState, useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Construction ERP",
  description: "Mini ERP for construction",
};

interface Project {
  id: number;
  name: string;
}

interface Location {
  id: number;
  name: string;
  type: string;
}

function ContextBar() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [projects, setProjects] = useState<Project[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);

  const selectedProject = searchParams.get("projectId") || "";
  const selectedLocation = searchParams.get("locationId") || "";

  useEffect(() => {
    Promise.all([
      fetch("/api/projects").then(r => r.json()),
      fetch("/api/locations").then(r => r.json()),
    ]).then(([p, l]) => {
      setProjects(p);
      setLocations(l);
    });
  }, []);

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
          {locations.filter(l => l.type !== "scrap").map((l) => (
            <option key={l.id} value={l.id}>{l.name} ({l.type})</option>
          ))}
        </select>
      </div>
      {selectedProject && (
        <span className="text-xs text-blue-600 ml-auto">
          Context: Project #{selectedProject} selected
        </span>
      )}
    </div>
  );
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <div className="min-h-screen bg-gray-50">
          <nav className="bg-white border-b border-gray-200 px-4 py-2">
            <div className="flex items-center gap-6">
              <Link href="/dashboard" className="text-lg font-semibold text-gray-800">
                Construction ERP
              </Link>
              <div className="flex gap-4 text-sm">
                <Link href="/dashboard" className="text-gray-600 hover:text-gray-900">Dashboard</Link>
                <Link href="/procurement" className="text-gray-600 hover:text-gray-900">Procurement</Link>
                <Link href="/inventory" className="text-gray-600 hover:text-gray-900">Inventory</Link>
                <Link href="/costs" className="text-gray-600 hover:text-gray-900">Costs</Link>
                <Link href="/master" className="text-gray-600 hover:text-gray-900">Master</Link>
              </div>
            </div>
          </nav>
          <ContextBar />
          <main className="p-4">
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}