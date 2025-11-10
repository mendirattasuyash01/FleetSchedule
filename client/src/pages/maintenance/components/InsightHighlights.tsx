import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, TrendingUp, DollarSign } from "lucide-react";
import type { InsightsData } from "../hooks/useMaintenanceAnalytics";
import { format } from "date-fns";

interface InsightHighlightsProps {
  insights: InsightsData;
  onVehicleClick?: (vehicleId: string) => void;
  isLoading?: boolean;
}

export function InsightHighlights({ insights, onVehicleClick, isLoading }: InsightHighlightsProps) {
  if (isLoading) {
    return (
      <div className="grid gap-4 sm:gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
        {[...Array(3)].map((_, i) => (
          <Card key={i}>
            <CardHeader>
              <div className="h-6 w-32 bg-muted animate-pulse rounded" />
            </CardHeader>
            <CardContent>
              <div className="h-24 bg-muted animate-pulse rounded" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
      {/* Top Cost Vehicles */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-destructive" />
            <div>
              <CardTitle className="text-base">Highest Cost Vehicles</CardTitle>
              <CardDescription>Top 3 by maintenance spending</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {insights?.topCostVehicles?.slice(0, 3).map((vehicle, index) => (
              <div
                key={vehicle.vehicleId}
                className="flex items-center justify-between p-2 rounded-lg hover-elevate cursor-pointer border"
                onClick={() => onVehicleClick?.(vehicle.vehicleId)}
                data-testid={`top-vehicle-${index}`}
              >
                <div>
                  <p className="font-medium text-sm">{vehicle.vehicleId}</p>
                  <Badge variant="outline" className="text-xs mt-1">{vehicle.category}</Badge>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-sm">₹{vehicle.totalCost.toLocaleString('en-IN')}</p>
                  <p className="text-xs text-muted-foreground">{vehicle.recordCount} records</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Top Cost Categories */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <DollarSign className="h-5 w-5 text-primary" />
            <div>
              <CardTitle className="text-base">Expensive Categories</CardTitle>
              <CardDescription>Categories with highest spending</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {insights?.topCostCategories?.slice(0, 3).map((category, index) => (
              <div
                key={category.category}
                className="flex items-center justify-between p-2 rounded-lg border"
                data-testid={`top-category-${index}`}
              >
                <div>
                  <p className="font-medium text-sm">{category.category}</p>
                  <p className="text-xs text-muted-foreground">{category.vehicleCount} vehicles</p>
                </div>
                <p className="font-semibold text-sm">₹{category.totalCost.toLocaleString('en-IN')}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Recent High Cost Records */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-warning" />
            <div>
              <CardTitle className="text-base">Recent High-Cost Items</CardTitle>
              <CardDescription>Expensive parts in last 30 days</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {insights?.recentHighCostRecords?.slice(0, 3).map((record, index) => (
              <div
                key={index}
                className="flex items-center justify-between p-2 rounded-lg border"
                data-testid={`high-cost-record-${index}`}
              >
                <div>
                  <p className="font-medium text-sm">{record.partName}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <p className="text-xs text-muted-foreground">{record.vehicleId}</p>
                    <Badge variant="secondary" className="text-xs">{record.daysAgo}d ago</Badge>
                  </div>
                </div>
                <p className="font-semibold text-sm text-destructive">₹{record.cost.toLocaleString('en-IN')}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
