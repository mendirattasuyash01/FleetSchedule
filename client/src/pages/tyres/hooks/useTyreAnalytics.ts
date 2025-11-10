import { useQuery } from "@tanstack/react-query";

export function useTyreTimeSeries(days: number, siteId?: string | null) {
  return useQuery<Array<{ date: string; count: number }>>({
    queryKey: ["/api/tyres/analytics/timeseries", { days, siteId }],
  });
}

export function useTyreCategoryStats(siteId?: string | null) {
  return useQuery<Array<{
    category: string;
    totalReplacements: number;
    recentReplacements: number;
    vehicleCount: number;
  }>>({
    queryKey: ["/api/tyres/analytics/categories", { siteId }],
  });
}

export function useTyreInsights(siteId?: string | null) {
  return useQuery<{
    topReplacementVehicles: Array<{ vehicleId: string; category: string; totalReplacements: number }>;
    topReplacementCategories: Array<{ category: string; totalReplacements: number; vehicleCount: number }>;
    recentReplacements: Array<{ vehicleId: string; newTyreNo: string; fittingDate: Date; daysAgo: number }>;
  }>({
    queryKey: ["/api/tyres/analytics/insights", { siteId }],
  });
}

export function useTyreStats(siteId?: string | null) {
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
    queryKey: ["/api/tyres/stats", { siteId }],
  });
}
