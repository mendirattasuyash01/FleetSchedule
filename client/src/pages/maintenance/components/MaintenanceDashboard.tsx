import { useState } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { useQuery } from "@tanstack/react-query";
import type { Vehicle } from "@shared/schema";
import {
  useMaintenanceTimeSeries,
  useMaintenanceCategoryStats,
  useMaintenanceMechanicStats,
  useMaintenanceInsights,
  useMaintenanceStats,
} from "../hooks/useMaintenanceAnalytics";
import { OverviewKpis } from "./OverviewKpis";
import { CostTrendPanel } from "./CostTrendPanel";
import { CategoryDistributionChart } from "./CategoryDistributionChart";
import { MechanicLeaderboard } from "./MechanicLeaderboard";
import { InsightHighlights } from "./InsightHighlights";

interface MaintenanceDashboardProps {
  onVehicleClick?: (vehicleId: string) => void;
  selectedSiteId?: string | null;
}

export function MaintenanceDashboard({ onVehicleClick, selectedSiteId }: MaintenanceDashboardProps) {
  const [trendPeriod, setTrendPeriod] = useState(30);
  const [vehicleFilter, setVehicleFilter] = useState<string>("all");

  // Fetch vehicles for filter
  const { data: vehicles = [] } = useQuery<Vehicle[]>({
    queryKey: ["/api/vehicles", { siteId: selectedSiteId }],
  });

  // Convert "all" to undefined for the API call
  const activeVehicleFilter = vehicleFilter === "all" ? undefined : vehicleFilter;

  // Fetch analytics data using custom hooks
  const { data: timeSeries = [], isLoading: isLoadingTimeSeries } = useMaintenanceTimeSeries(trendPeriod, selectedSiteId);
  const { data: categoryStats = [], isLoading: isLoadingCategories } = useMaintenanceCategoryStats(selectedSiteId);
  const { data: mechanicStats = [], isLoading: isLoadingMechanics } = useMaintenanceMechanicStats(selectedSiteId);
  const { data: insights, isLoading: isLoadingInsights } = useMaintenanceInsights(selectedSiteId);
  const { data: stats, isLoading: isLoadingStats } = useMaintenanceStats(activeVehicleFilter, selectedSiteId);

  const handleCategoryClick = (category: string) => {
    // Filter vehicles by category and select first one
    const categoryVehicles = vehicles.filter(v => v.category === category);
    if (categoryVehicles.length > 0) {
      setVehicleFilter(categoryVehicles[0].id);
    }
  };

  const handleVehicleClickFromInsights = (vehicleId: string) => {
    // Find vehicle by vehicleId string and set filter to its UUID
    const vehicle = vehicles.find(v => v.vehicleId === vehicleId);
    if (vehicle) {
      setVehicleFilter(vehicle.id);
    }
    onVehicleClick?.(vehicleId);
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header with Vehicle Filter */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 sm:gap-4">
        <div className="min-w-0">
          <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold tracking-tight">Maintenance Analytics</h2>
          <p className="text-xs sm:text-sm text-muted-foreground">Comprehensive insights into fleet maintenance costs and trends</p>
        </div>
        <div className="w-full sm:w-64">
          <Label htmlFor="vehicle-filter" className="text-xs sm:text-sm font-medium mb-2 block">Filter by Vehicle</Label>
          <Select value={vehicleFilter} onValueChange={setVehicleFilter}>
            <SelectTrigger id="vehicle-filter" data-testid="select-vehicle-filter">
              <SelectValue placeholder="All vehicles" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Vehicles</SelectItem>
              {vehicles.map((vehicle) => (
                <SelectItem key={vehicle.id} value={vehicle.id}>
                  {vehicle.vehicleId} ({vehicle.category})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* KPI Cards */}
      {stats && <OverviewKpis stats={stats} isLoading={isLoadingStats} />}

      {/* Charts Row - Responsive Grid */}
      <div className="grid gap-4 sm:gap-6 grid-cols-1 lg:grid-cols-2">
        <CostTrendPanel
          timeSeries={timeSeries}
          selectedPeriod={trendPeriod}
          onPeriodChange={setTrendPeriod}
          isLoading={isLoadingTimeSeries}
        />
        <CategoryDistributionChart
          categoryStats={categoryStats}
          onCategoryClick={handleCategoryClick}
          isLoading={isLoadingCategories}
        />
      </div>

      {/* Insights Row */}
      {insights && (
        <InsightHighlights
          insights={insights}
          onVehicleClick={handleVehicleClickFromInsights}
          isLoading={isLoadingInsights}
        />
      )}

      {/* Mechanic Leaderboard */}
      <MechanicLeaderboard mechanicStats={mechanicStats} isLoading={isLoadingMechanics} />
    </div>
  );
}
