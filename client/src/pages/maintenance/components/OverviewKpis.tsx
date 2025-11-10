import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DollarSign, Wrench, TrendingUp, TrendingDown } from "lucide-react";
import type { CostStats } from "../hooks/useMaintenanceAnalytics";

interface OverviewKpisProps {
  stats: CostStats;
  isLoading?: boolean;
}

export function OverviewKpis({ stats, isLoading }: OverviewKpisProps) {
  if (isLoading) {
    return (
      <div className="grid gap-3 sm:gap-4 grid-cols-2 lg:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <Card key={i}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-xs sm:text-sm font-medium">Loading...</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-8 bg-muted animate-pulse rounded" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  const kpis = [
    {
      title: "Total Maintenance Cost",
      value: `₹${stats.totalCost.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      icon: DollarSign,
      testId: "kpi-total-cost",
      description: "Across entire fleet",
    },
    {
      title: "Average Cost per Vehicle",
      value: `₹${stats.averageCostPerVehicle.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      icon: TrendingUp,
      testId: "kpi-avg-cost",
      description: `${stats.vehicleCount} vehicles serviced`,
    },
    {
      title: "Total Records",
      value: stats.recordCount.toLocaleString(),
      icon: Wrench,
      testId: "kpi-record-count",
      description: "Maintenance events",
    },
    {
      title: "Vehicles Serviced",
      value: stats.vehicleCount.toLocaleString(),
      icon: TrendingUp,
      testId: "kpi-vehicle-count",
      description: "Out of fleet",
    },
  ];

  return (
    <div className="grid gap-3 sm:gap-4 grid-cols-2 lg:grid-cols-4">
      {kpis.map((kpi) => (
        <Card key={kpi.testId} data-testid={kpi.testId}>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-xs sm:text-sm font-medium">{kpi.title}</CardTitle>
            <kpi.icon className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-lg sm:text-2xl font-bold">{kpi.value}</div>
            <p className="text-[10px] sm:text-xs text-muted-foreground mt-1">{kpi.description}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
