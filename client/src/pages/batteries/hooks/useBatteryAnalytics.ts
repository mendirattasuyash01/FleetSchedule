import { useQuery } from "@tanstack/react-query";

export function useBatteryTimeSeries(days: number, siteId?: string | null) {
  return useQuery<Array<{ date: string; count: number }>>({
    queryKey: ["/api/batteries/analytics/timeseries", { days, siteId }],
  });
}

export function useBatteryCategoryStats(siteId?: string | null) {
  return useQuery<Array<{
    category: string;
    totalReplacements: number;
    recentReplacements: number;
    vehicleCount: number;
  }>>({
    queryKey: ["/api/batteries/analytics/categories", { siteId }],
  });
}

export function useBatteryInsights(siteId?: string | null) {
  return useQuery<{
    topReplacementVehicles: Array<{ vehicleId: string; category: string; totalReplacements: number }>;
    topReplacementCategories: Array<{ category: string; totalReplacements: number; vehicleCount: number }>;
    recentReplacements: Array<{ vehicleId: string; newBatteryNo: string; fittingDate: Date; daysAgo: number }>;
  }>({
    queryKey: ["/api/batteries/analytics/insights", { siteId }],
  });
}

export function useBatteryStats(siteId?: string | null) {
  return useQuery<{
    recent: number;
    medium: number;
    old: number;
    total: number;
    labels: {
      recent: string;
      medium: string;
      old: string;
    };
  }>({
    queryKey: ["/api/batteries/stats", { siteId }],
  });
}
