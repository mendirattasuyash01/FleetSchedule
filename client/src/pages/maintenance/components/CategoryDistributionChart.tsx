import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from "recharts";
import type { CategoryStats } from "../hooks/useMaintenanceAnalytics";

interface CategoryDistributionChartProps {
  categoryStats: CategoryStats[];
  onCategoryClick?: (category: string) => void;
  isLoading?: boolean;
}

const COLORS = [
  'hsl(var(--chart-1))',
  'hsl(var(--chart-2))',
  'hsl(var(--chart-3))',
  'hsl(var(--chart-4))',
  'hsl(var(--chart-5))',
];

export function CategoryDistributionChart({ categoryStats, onCategoryClick, isLoading }: CategoryDistributionChartProps) {
  const chartData = categoryStats.map(stat => ({
    name: stat.category,
    value: stat.totalCost,
    recordCount: stat.recordCount,
    vehicleCount: stat.vehicleCount,
  }));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Cost by Category</CardTitle>
        <CardDescription>Distribution of maintenance spending across vehicle categories</CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="h-[300px] flex items-center justify-center">
            <p className="text-muted-foreground">Loading category data...</p>
          </div>
        ) : chartData.length === 0 ? (
          <div className="h-[300px] flex items-center justify-center">
            <p className="text-muted-foreground">No category data available</p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={chartData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                outerRadius={100}
                fill="#8884d8"
                dataKey="value"
                onClick={(data) => onCategoryClick?.(data.name)}
                cursor="pointer"
              >
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip 
                formatter={(value: number, name, props) => [
                  `₹${value.toLocaleString('en-IN', { minimumFractionDigits: 2 })} (${props.payload.recordCount} records)`,
                  'Cost'
                ]}
              />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
}
