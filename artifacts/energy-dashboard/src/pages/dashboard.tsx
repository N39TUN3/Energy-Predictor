import { useMemo } from "react";
import { useGetEnergySummary, getGetEnergySummaryQueryKey, useListEnergyBySector, getListEnergyBySectorQueryKey, useListAnomalies, getListAnomaliesQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { format } from "date-fns";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from "recharts";
import { AlertTriangle, TrendingUp, TrendingDown, Zap, Clock, Activity } from "lucide-react";
import { Badge } from "@/components/ui/badge";

const COLORS = ['hsl(var(--chart-1))', 'hsl(var(--chart-2))', 'hsl(var(--chart-3))', 'hsl(var(--chart-4))'];

export default function Dashboard() {
  const sectorParams = useMemo(() => {
    const endDate = new Date();
    endDate.setHours(23, 59, 59, 999);
    const startDate = new Date(endDate);
    startDate.setDate(startDate.getDate() - 7);
    startDate.setHours(0, 0, 0, 0);
    return {
      startDate: startDate.toISOString(),
      endDate: endDate.toISOString(),
    };
  }, []);

  const { data: summary, isLoading: loadingSummary } = useGetEnergySummary({
    query: { queryKey: getGetEnergySummaryQueryKey() }
  });

  const { data: sectors, isLoading: loadingSectors } = useListEnergyBySector(sectorParams, {
    query: { queryKey: getListEnergyBySectorQueryKey(sectorParams) }
  });

  const { data: anomalies, isLoading: loadingAnomalies } = useListAnomalies({
    query: { queryKey: getListAnomaliesQueryKey() }
  });

  if (loadingSummary || loadingSectors || loadingAnomalies) {
    return <div className="animate-pulse space-y-4">
      <div className="h-32 bg-card rounded-md border border-border" />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="h-64 bg-card rounded-md border border-border" />
        <div className="h-64 bg-card rounded-md border border-border" />
      </div>
    </div>;
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500 font-mono">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold uppercase tracking-widest text-foreground">Mission Control</h1>
        <div className="text-sm text-muted-foreground bg-muted px-3 py-1 rounded">
          {format(new Date(), "yyyy-MM-dd HH:mm:ss")}
        </div>
      </div>

      {summary && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="bg-card border-border">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Total Load (Today)</CardTitle>
              <Zap className="h-4 w-4 text-chart-1" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-chart-1">{summary.totalKwhToday.toLocaleString()} <span className="text-sm text-muted-foreground font-normal">kWh</span></div>
              <p className="text-xs text-muted-foreground mt-1 flex items-center">
                {summary.percentChangeVsLastMonth > 0 ? (
                  <span className="text-destructive flex items-center"><TrendingUp className="w-3 h-3 mr-1"/> +{summary.percentChangeVsLastMonth}%</span>
                ) : (
                  <span className="text-chart-3 flex items-center"><TrendingDown className="w-3 h-3 mr-1"/> {summary.percentChangeVsLastMonth}%</span>
                )}
                <span className="ml-2">vs last month</span>
              </p>
            </CardContent>
          </Card>

          <Card className="bg-card border-border">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Peak Load</CardTitle>
              <Activity className="h-4 w-4 text-chart-2" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-chart-2">{summary.peakKwh.toLocaleString()} <span className="text-sm text-muted-foreground font-normal">kWh</span></div>
              <p className="text-xs text-muted-foreground mt-1">
                at {format(new Date(summary.peakTimestamp), "HH:mm")}
              </p>
            </CardContent>
          </Card>

          <Card className="bg-card border-border">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Active Sectors</CardTitle>
              <LayoutDashboard className="h-4 w-4 text-chart-4" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-chart-4">{summary.activeSectors}</div>
              <p className="text-xs text-muted-foreground mt-1">Reporting normally</p>
            </CardContent>
          </Card>

          <Card className="bg-card border-border">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Forecast (7d)</CardTitle>
              <Clock className="h-4 w-4 text-chart-5" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-chart-5">{summary.forecastKwhNextWeek.toLocaleString()} <span className="text-sm text-muted-foreground font-normal">kWh</span></div>
              <p className="text-xs text-muted-foreground mt-1">Predicted consumption</p>
            </CardContent>
          </Card>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="border-border">
          <CardHeader>
            <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Sector Breakdown</CardTitle>
          </CardHeader>
          <CardContent className="h-[300px]">
            {sectors && (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={sectors}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="totalKwh"
                    nameKey="sector"
                  >
                    {sectors.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <RechartsTooltip 
                    contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', color: 'hsl(var(--foreground))' }}
                    itemStyle={{ color: 'hsl(var(--foreground))' }}
                    formatter={(value: number) => [`${value.toLocaleString()} kWh`, 'Consumption']}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card className="border-border">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Recent Anomalies</CardTitle>
            <Badge variant="outline" className="bg-destructive/10 text-destructive border-destructive/20">
              {anomalies?.length || 0} Alerts
            </Badge>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {anomalies?.slice(0, 4).map((anomaly) => (
                <div key={anomaly.id} className="flex items-start justify-between border-b border-border pb-4 last:border-0 last:pb-0">
                  <div>
                    <div className="flex items-center space-x-2">
                      <AlertTriangle className={`w-4 h-4 ${anomaly.severity === 'high' ? 'text-destructive' : anomaly.severity === 'medium' ? 'text-chart-4' : 'text-chart-2'}`} />
                      <span className="font-bold text-sm uppercase">{anomaly.sector}</span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">{format(new Date(anomaly.timestamp), "MMM dd, HH:mm")}</p>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-bold text-destructive">+{anomaly.deviationPercent}%</div>
                    <div className="text-xs text-muted-foreground">{anomaly.actualKwh} / {anomaly.expectedKwh} kWh</div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function LayoutDashboard(props: React.SVGProps<SVGSVGElement>) {
  return <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/></svg>;
}
