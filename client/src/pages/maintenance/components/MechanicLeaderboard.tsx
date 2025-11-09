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
          <Award className="h-5 w-5 text-primary" />
          <div>
            <CardTitle>Mechanic Leaderboard</CardTitle>
            <CardDescription>Top performers by maintenance volume and cost</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-16 bg-muted animate-pulse rounded" />
            ))}
          </div>
        ) : topMechanics.length === 0 ? (
          <p className="text-center text-muted-foreground py-8">No mechanic data available</p>
        ) : (
          <div className="space-y-3">
            {topMechanics.map((mechanic, index) => (
              <div
                key={mechanic.mechanicName}
                className="flex items-center justify-between p-3 rounded-lg border hover-elevate"
                data-testid={`mechanic-${index}`}
              >
                <div className="flex items-center gap-3">
                  <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10">
                    <span className="text-sm font-bold text-primary">#{index + 1}</span>
                  </div>
                  <div>
                    <p className="font-medium">{mechanic.mechanicName}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge variant="outline" className="text-xs">
                        <Wrench className="h-3 w-3 mr-1" />
                        {mechanic.recordCount} jobs
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        Avg: ₹{mechanic.avgCostPerRecord.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-semibold">
                    ₹{mechanic.totalCost.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </p>
                  <p className="text-xs text-muted-foreground">Total cost</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
