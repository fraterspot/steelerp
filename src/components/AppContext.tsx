"use client";

import { createContext, useContext, useState, useEffect, ReactNode } from "react";

interface Project {
  id: number;
  name: string;
}

interface Location {
  id: number;
  name: string;
  type: string;
}

interface RecentActivity {
  id: number;
  type: string;
  description: string;
  location: string;
  timestamp: Date;
}

interface AppContextType {
  projects: Project[];
  locations: Location[];
  warehouses: Location[];
  selectedProjectId: number | null;
  selectedLocationId: number | null;
  recentActivity: RecentActivity[];
  setSelectedProjectId: (id: number | null) => void;
  setSelectedLocationId: (id: number | null) => void;
  addActivity: (activity: Omit<RecentActivity, "id" | "timestamp">) => void;
}

const AppContext = createContext<AppContextType | null>(null);

export function useAppContext() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useAppContext must be used within Provider");
  return ctx;
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [warehouses, setWarehouses] = useState<Location[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(null);
  const [selectedLocationId, setSelectedLocationId] = useState<number | null>(null);
  const [recentActivity, setRecentActivity] = useState<RecentActivity[]>([]);

  useEffect(() => {
    Promise.all([
      fetch("/api/projects").then(r => r.json()),
      fetch("/api/locations").then(r => r.json()),
    ]).then(([p, l]) => {
      setProjects(p);
      setLocations(l);
      setWarehouses((l as Location[]).filter(loc => loc.type === "warehouse"));
    });
  }, []);

  const addActivity = (activity: Omit<RecentActivity, "id" | "timestamp">) => {
    const newActivity: RecentActivity = {
      ...activity,
      id: Date.now(),
      timestamp: new Date(),
    };
    setRecentActivity(prev => [newActivity, ...prev].slice(0, 20));
  };

  return (
    <AppContext.Provider value={{
      projects,
      locations,
      warehouses,
      selectedProjectId,
      selectedLocationId,
      recentActivity,
      setSelectedProjectId,
      setSelectedLocationId,
      addActivity,
    }}>
      {children}
    </AppContext.Provider>
  );
}
