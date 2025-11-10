import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Award, Wrench } from "lucide-react";
import type { MechanicStats } from "../hooks/useMaintenanceAnalytics";

interface MechanicLeaderboardProps {
  mechanicStats: MechanicStats[];
  isLoading?: boolean;
}

export function MechanicLeaderboard({ mechanicStats, isLoading }: MechanicLeaderboardProps) {
  const topMechanics = mechanicStats.slice(0, 5);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Award className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
          <div>
            <CardTitle className="text-base sm:text-lg">Mechanic Leaderboard</CardTitle>
            <CardDescription className="text-xs sm:text-sm">Top performers by maintenance volume and cost</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-2 sm:space-y-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-16 bg-muted animate-pulse rounded" />
            ))}
          </div>
        ) : topMechanics.length === 0 ? (
          <p className="text-center text-muted-foreground py-8 text-xs sm:text-sm">No mechanic data available</p>
        ) : (
          <div className="space-y-2 sm:space-y-3">
            {topMechanics.map((mechanic, index) => (
              <div
                key={mechanic.mechanicName}
                className="flex items-center justify-between p-2 sm:p-3 rounded-lg border hover-elevate"
                data-testid={`mechanic-${index}`}
              >
                <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                  <div className="flex items-center justify-center w-6 h-6 sm:w-8 sm:h-8 rounded-full bg-primary/10 flex-shrink-0">
                    <span className="text-xs sm:text-sm font-bold text-primary">#{index + 1}</span>
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium text-sm sm:text-base truncate">{mechanic.mechanicName}</p>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      <Badge variant="outline" className="text-[10px] sm:text-xs">
                        <Wrench className="h-2 w-2 sm:h-3 sm:w-3 mr-1" />
                        {mechanic.recordCount} jobs
                      </Badge>
                      <span className="text-[10px] sm:text-xs text-muted-foreground whitespace-nowrap">
                        Avg: ₹{mechanic.avgCostPerRecord.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="text-right ml-2 flex-shrink-0">
                  <p className="font-semibold text-sm sm:text-base">
                    ₹{mechanic.totalCost.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </p>
                  <p className="text-[10px] sm:text-xs text-muted-foreground">Total cost</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
