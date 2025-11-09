import { useQuery } from "@tanstack/react-query";

export interface TimeSeriesData {
  date: string;
  cost: number;
}

export interface CategoryStats {
  category: string;
  totalCost: number;
  recordCount: number;
  vehicleCount: number;
}

export interface MechanicStats {
  mechanicName: string;
  totalCost: number;
  recordCount: number;
  avgCostPerRecord: number;
}

export interface InsightsData {
  topCostVehicles: Array<{ 
    vehicleId: string; 
    category: string; 
    totalCost: number; 
    recordCount: number 
  }>;
  topCostCategories: Array<{ 
    category: string; 
    totalCost: number; 
    vehicleCount: number 
  }>;
  recentHighCostRecords: Array<{ 
    vehicleId: string; 
    partName: string; 
    cost: number; 
    date: Date; 
    daysAgo: number 
  }>;
}

export interface CostStats {
  totalCost: number;
  averageCostPerVehicle: number;
  vehicleCount: number;
  recordCount: number;
  costsByVehicle: Array<{
    vehicleId: string;
    category: string;
    totalCost: number;
    recordCount: number;
    lastMaintenanceDate: Date | null;
    currentHours: number;
  }>;
}

export function useMaintenanceTimeSeries(days: number, siteId?: string | null) {
  return useQuery<TimeSeriesData[]>({
    queryKey: ["/api/maintenance/analytics/timeseries", { days, siteId }],
    queryFn: async () => {
      let url = `/api/maintenance/analytics/timeseries?days=${days}`;
      if (siteId) url += `&siteId=${siteId}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('Failed to fetch time series');
      return res.json();
    },
  });
}

export function useMaintenanceCategoryStats(siteId?: string | null) {
  return useQuery<CategoryStats[]>({
    queryKey: ["/api/maintenance/analytics/categories", { siteId }],
  });
}

export function useMaintenanceMechanicStats(siteId?: string | null) {
  return useQuery<MechanicStats[]>({
    queryKey: ["/api/maintenance/analytics/mechanics", { siteId }],
  });
}

export function useMaintenanceInsights(siteId?: string | null) {
  return useQuery<InsightsData>({
    queryKey: ["/api/maintenance/analytics/insights", { siteId }],
  });
}

export function useMaintenanceStats(vehicleId?: string, siteId?: string | null) {
  return useQuery<CostStats>({
    queryKey: vehicleId 
      ? ["/api/maintenance/stats", { vehicleId, siteId }] 
      : ["/api/maintenance/stats", { siteId }],
    queryFn: async () => {
      let url = vehicleId ? `/api/maintenance/stats?vehicleId=${vehicleId}` : '/api/maintenance/stats';
      if (siteId) url += (vehicleId ? '&' : '?') + `siteId=${siteId}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('Failed to fetch stats');
      return res.json();
    },
  });
}
