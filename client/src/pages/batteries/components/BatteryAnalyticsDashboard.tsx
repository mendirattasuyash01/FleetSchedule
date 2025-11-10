import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { TrendingUp, Package, Clock, Activity } from "lucide-react";
import { useBatteryTimeSeries, useBatteryCategoryStats, useBatteryInsights, useBatteryStats } from "../hooks/useBatteryAnalytics";

interface BatteryAnalyticsDashboardProps {
  selectedSiteId?: string | null;
}

const COLORS = ["hsl(var(--chart-1))", "hsl(var(--chart-2))", "hsl(var(--chart-3))", "hsl(var(--chart-4))", "hsl(var(--chart-5))"];

export function BatteryAnalyticsDashboard({ selectedSiteId }: BatteryAnalyticsDashboardProps) {
  const [trendPeriod, setTrendPeriod] = useState(30);

  const { data: timeSeries = [], isLoading: isLoadingTimeSeries } = useBatteryTimeSeries(trendPeriod, selectedSiteId);
  const { data: categoryStats = [], isLoading: isLoadingCategories } = useBatteryCategoryStats(selectedSiteId);
  const { data: insights, isLoading: isLoadingInsights } = useBatteryInsights(selectedSiteId);
  const { data: stats, isLoading: isLoadingStats } = useBatteryStats(selectedSiteId);

  const totalReplacements = categoryStats.reduce((sum, cat) => sum + cat.totalReplacements, 0);
  const totalVehicles = categoryStats.reduce((sum, cat) => sum + cat.vehicleCount, 0);
  const recentReplacements = categoryStats.reduce((sum, cat) => sum + cat.recentReplacements, 0);

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold tracking-tight" data-testid="text-battery-analytics-title">Battery Analytics</h2>
        <p className="text-xs sm:text-sm text-muted-foreground">Track battery replacements, patterns, and insights across your fleet</p>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-3 sm:gap-4 grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs sm:text-sm font-medium">Total Replacements</CardTitle>
            <Package className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-lg sm:text-2xl font-bold" data-testid="text-total-replacements">{totalReplacements}</div>
            <p className="text-[10px] sm:text-xs text-muted-foreground">Across all vehicles</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs sm:text-sm font-medium">Vehicles Serviced</CardTitle>
            <Activity className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-lg sm:text-2xl font-bold" data-testid="text-vehicles-serviced">{totalVehicles}</div>
            <p className="text-[10px] sm:text-xs text-muted-foreground">Unique vehicles</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs sm:text-sm font-medium">Recent Replacements</CardTitle>
            <Clock className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-lg sm:text-2xl font-bold" data-testid="text-recent-replacements">{recentReplacements}</div>
            <p className="text-[10px] sm:text-xs text-muted-foreground">Last 30 days</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs sm:text-sm font-medium">Avg per Vehicle</CardTitle>
            <TrendingUp className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-lg sm:text-2xl font-bold" data-testid="text-avg-per-vehicle">
              {totalVehicles > 0 ? (totalReplacements / totalVehicles).toFixed(1) : "0"}
            </div>
            <p className="text-[10px] sm:text-xs text-muted-foreground">Replacements per vehicle</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid gap-4 sm:gap-6 grid-cols-1 lg:grid-cols-2">
        {/* Time Series Chart */}
        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-4">
              <div className="min-w-0">
                <CardTitle className="text-base sm:text-lg">Replacement Trend</CardTitle>
                <CardDescription className="text-xs sm:text-sm">Daily battery replacements over time</CardDescription>
              </div>
              <Select value={String(trendPeriod)} onValueChange={(v) => setTrendPeriod(Number(v))}>
                <SelectTrigger className="w-full sm:w-32" data-testid="select-trend-period">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="7">7 days</SelectItem>
                  <SelectItem value="30">30 days</SelectItem>
                  <SelectItem value="90">90 days</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent>
            {isLoadingTimeSeries ? (
              <div className="h-48 sm:h-64 lg:h-80 flex items-center justify-center text-muted-foreground text-xs sm:text-sm">Loading...</div>
            ) : timeSeries.length === 0 ? (
              <div className="h-48 sm:h-64 lg:h-80 flex items-center justify-center text-muted-foreground text-xs sm:text-sm">No data available</div>
            ) : (
              <>
                <ResponsiveContainer width="100%" height={240} className="sm:hidden">
                  <LineChart data={timeSeries}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis dataKey="date" className="text-[10px]" />
                    <YAxis className="text-[10px]" />
                    <Tooltip contentStyle={{ fontSize: '12px' }} />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Line type="monotone" dataKey="count" stroke="hsl(var(--primary))" name="Replacements" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
                <ResponsiveContainer width="100%" height={320} className="hidden sm:block">
                  <LineChart data={timeSeries}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis dataKey="date" className="text-xs" />
                    <YAxis className="text-xs" />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="count" stroke="hsl(var(--primary))" name="Replacements" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </>
            )}
          </CardContent>
        </Card>

        {/* Category Distribution Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base sm:text-lg">Category Distribution</CardTitle>
            <CardDescription className="text-xs sm:text-sm">Replacements by vehicle category</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoadingCategories ? (
              <div className="h-48 sm:h-64 lg:h-80 flex items-center justify-center text-muted-foreground text-xs sm:text-sm">Loading...</div>
            ) : categoryStats.length === 0 ? (
              <div className="h-48 sm:h-64 lg:h-80 flex items-center justify-center text-muted-foreground text-xs sm:text-sm">No data available</div>
            ) : (
              <>
                <ResponsiveContainer width="100%" height={240} className="sm:hidden">
                  <PieChart>
                    <Pie
                      data={categoryStats}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={(entry) => `${entry.category}: ${entry.totalReplacements}`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="totalReplacements"
                    >
                      {categoryStats.map((_entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ fontSize: '12px' }} />
                  </PieChart>
                </ResponsiveContainer>
                <ResponsiveContainer width="100%" height={320} className="hidden sm:block">
                  <PieChart>
                    <Pie
                      data={categoryStats}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={(entry) => `${entry.category}: ${entry.totalReplacements}`}
                      outerRadius={100}
                      fill="#8884d8"
                      dataKey="totalReplacements"
                    >
                      {categoryStats.map((_entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Age Distribution */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base sm:text-lg">Age Distribution</CardTitle>
          <CardDescription className="text-xs sm:text-sm">Batteries grouped by fitting age</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoadingStats ? (
            <div className="h-48 sm:h-64 lg:h-[300px] flex items-center justify-center text-muted-foreground text-xs sm:text-sm">Loading...</div>
          ) : stats && stats.labels ? (
            <>
              <ResponsiveContainer width="100%" height={220} className="sm:hidden">
                <BarChart data={[
                  { name: stats.labels.recent, count: stats.recent },
                  { name: stats.labels.medium, count: stats.medium },
                  { name: stats.labels.old, count: stats.old },
                ]}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="name" className="text-[10px]" />
                  <YAxis className="text-[10px]" />
                  <Tooltip contentStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="count" fill="hsl(var(--primary))" />
                </BarChart>
              </ResponsiveContainer>
              <ResponsiveContainer width="100%" height={300} className="hidden sm:block">
                <BarChart data={[
                  { name: stats.labels.recent, count: stats.recent },
                  { name: stats.labels.medium, count: stats.medium },
                  { name: stats.labels.old, count: stats.old },
                ]}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="name" className="text-xs" />
                  <YAxis className="text-xs" />
                  <Tooltip />
                  <Bar dataKey="count" fill="hsl(var(--primary))" />
                </BarChart>
              </ResponsiveContainer>
            </>
          ) : (
            <div className="h-48 sm:h-64 lg:h-[300px] flex items-center justify-center text-muted-foreground text-xs sm:text-sm">No data available</div>
          )}
        </CardContent>
      </Card>

      {/* Insights */}
      {insights && !isLoadingInsights && (
        <div className="grid gap-4 sm:gap-6 grid-cols-1 md:grid-cols-2">
          {/* Top Vehicles by Replacement Count */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base sm:text-lg">Top Vehicles by Replacements</CardTitle>
              <CardDescription className="text-xs sm:text-sm">Vehicles with most battery replacements</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 sm:space-y-3">
                {insights.topReplacementVehicles.slice(0, 5).map((vehicle, idx) => (
                  <div key={idx} className="flex items-center justify-between text-sm sm:text-base" data-testid={`row-top-vehicle-${idx}`}>
                    <div>
                      <div className="font-medium">{vehicle.vehicleId}</div>
                      <div className="text-xs sm:text-sm text-muted-foreground">{vehicle.category}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold">{vehicle.totalReplacements}</div>
                      <div className="text-[10px] sm:text-xs text-muted-foreground">replacements</div>
                    </div>
                  </div>
                ))}
                {insights.topReplacementVehicles.length === 0 && (
                  <div className="text-center text-muted-foreground py-4 text-xs sm:text-sm">No data available</div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Recent Replacements */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base sm:text-lg">Recent Replacements</CardTitle>
              <CardDescription className="text-xs sm:text-sm">Latest battery installations</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 sm:space-y-3">
                {insights.recentReplacements.slice(0, 5).map((replacement, idx) => (
                  <div key={idx} className="flex items-center justify-between text-sm sm:text-base" data-testid={`row-recent-replacement-${idx}`}>
                    <div className="min-w-0 flex-1">
                      <div className="font-medium truncate">{replacement.vehicleId}</div>
                      <div className="text-xs sm:text-sm text-muted-foreground truncate">Battery #{replacement.newBatteryNo}</div>
                    </div>
                    <div className="text-right ml-2">
                      <div className="font-bold whitespace-nowrap">{replacement.daysAgo} days ago</div>
                      <div className="text-[10px] sm:text-xs text-muted-foreground whitespace-nowrap">{new Date(replacement.fittingDate).toLocaleDateString()}</div>
                    </div>
                  </div>
                ))}
                {insights.recentReplacements.length === 0 && (
                  <div className="text-center text-muted-foreground py-4 text-xs sm:text-sm">No data available</div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
