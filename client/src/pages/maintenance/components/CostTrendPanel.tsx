import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { LineChart, Line, ResponsiveContainer, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from "recharts";
import type { TimeSeriesData } from "../hooks/useMaintenanceAnalytics";
import { format } from "date-fns";

interface CostTrendPanelProps {
  timeSeries: TimeSeriesData[];
  selectedPeriod: number;
  onPeriodChange: (days: number) => void;
  isLoading?: boolean;
}

export function CostTrendPanel({ timeSeries, selectedPeriod, onPeriodChange, isLoading }: CostTrendPanelProps) {
  const periods = [
    { label: "7D", days: 7 },
    { label: "30D", days: 30 },
    { label: "90D", days: 90 },
  ];

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
          <div className="min-w-0">
            <CardTitle className="text-base sm:text-lg">Cost Trend Over Time</CardTitle>
            <CardDescription className="text-xs sm:text-sm">Daily maintenance spending pattern</CardDescription>
          </div>
          <div className="flex gap-2 flex-wrap sm:flex-nowrap" data-testid="period-toggle">
            {periods.map((period) => (
              <Button
                key={period.days}
                variant={selectedPeriod === period.days ? "default" : "outline"}
                size="sm"
                onClick={() => onPeriodChange(period.days)}
                data-testid={`button-period-${period.days}`}
              >
                {period.label}
              </Button>
            ))}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="h-48 sm:h-64 lg:h-[300px] flex items-center justify-center">
            <p className="text-muted-foreground text-xs sm:text-sm">Loading trend data...</p>
          </div>
        ) : timeSeries.length === 0 ? (
          <div className="h-48 sm:h-64 lg:h-[300px] flex items-center justify-center">
            <p className="text-muted-foreground text-xs sm:text-sm">No data available for selected period</p>
          </div>
        ) : (
          <>
            <ResponsiveContainer width="100%" height={220} className="sm:hidden">
              <LineChart data={timeSeries}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="date" 
                  tickFormatter={(value) => format(new Date(value), 'MMM dd')}
                  tick={{ fontSize: 10 }}
                />
                <YAxis 
                  tickFormatter={(value) => `₹${value.toLocaleString()}`}
                  tick={{ fontSize: 10 }}
                />
                <Tooltip 
                  formatter={(value: number) => [`₹${value.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`, 'Cost']}
                  labelFormatter={(label) => format(new Date(label), 'MMM dd, yyyy')}
                  contentStyle={{ fontSize: '12px' }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Line 
                  type="monotone" 
                  dataKey="cost" 
                  name="Daily Cost"
                  stroke="hsl(var(--primary))" 
                  strokeWidth={2}
                  dot={{ r: 2 }}
                  activeDot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
            <ResponsiveContainer width="100%" height={300} className="hidden sm:block">
              <LineChart data={timeSeries}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="date" 
                  tickFormatter={(value) => format(new Date(value), 'MMM dd')}
                  tick={{ fontSize: 12 }}
                />
                <YAxis 
                  tickFormatter={(value) => `₹${value.toLocaleString()}`}
                  tick={{ fontSize: 12 }}
                />
                <Tooltip 
                  formatter={(value: number) => [`₹${value.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`, 'Cost']}
                  labelFormatter={(label) => format(new Date(label), 'MMM dd, yyyy')}
                />
                <Legend />
                <Line 
                  type="monotone" 
                  dataKey="cost" 
                  name="Daily Cost"
                  stroke="hsl(var(--primary))" 
                  strokeWidth={2}
                  dot={{ r: 3 }}
                  activeDot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </>
        )}
      </CardContent>
    </Card>
  );
}
