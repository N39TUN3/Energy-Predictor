import { useState } from "react";
import { useGetEnergyTrends, getGetEnergyTrendsQueryKey, GetEnergyTrendsPeriod } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { format } from "date-fns";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer } from "recharts";
import { ArrowUpRight, ArrowDownRight, Minus } from "lucide-react";

export default function Trends() {
  const [period, setPeriod] = useState<GetEnergyTrendsPeriod>('month');

  const { data: trends, isLoading } = useGetEnergyTrends(
    { period },
    { query: { queryKey: getGetEnergyTrendsQueryKey({ period }) } }
  );

  return (
    <div className="space-y-6 font-mono">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h1 className="text-2xl font-bold uppercase tracking-widest text-foreground">Trend Analysis</h1>
        <Select value={period} onValueChange={(val: any) => setPeriod(val)}>
          <SelectTrigger className="w-[180px] bg-card border-border">
            <SelectValue placeholder="Period" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="week">1 Week</SelectItem>
            <SelectItem value="month">1 Month</SelectItem>
            <SelectItem value="quarter">1 Quarter</SelectItem>
            <SelectItem value="year">1 Year</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="border-border bg-card">
          <CardHeader>
            <CardTitle className="text-xs text-muted-foreground uppercase tracking-wider">Overall Trajectory</CardTitle>
          </CardHeader>
          <CardContent className="flex items-center">
            {isLoading ? (
               <div className="h-8 w-24 bg-muted animate-pulse rounded" />
            ) : (
              <>
                {trends?.overallTrend === 'increasing' && <ArrowUpRight className="w-8 h-8 text-destructive mr-3" />}
                {trends?.overallTrend === 'decreasing' && <ArrowDownRight className="w-8 h-8 text-chart-3 mr-3" />}
                {trends?.overallTrend === 'stable' && <Minus className="w-8 h-8 text-muted-foreground mr-3" />}
                <div className="text-2xl font-bold uppercase">{trends?.overallTrend}</div>
              </>
            )}
          </CardContent>
        </Card>

        <Card className="border-border bg-card">
          <CardHeader>
            <CardTitle className="text-xs text-muted-foreground uppercase tracking-wider">Growth Rate</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
               <div className="h-8 w-24 bg-muted animate-pulse rounded" />
            ) : (
              <div className={`text-2xl font-bold ${trends?.growthRate && trends.growthRate > 0 ? 'text-destructive' : 'text-chart-3'}`}>
                {trends?.growthRate && trends.growthRate > 0 ? '+' : ''}{trends?.growthRate}%
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-border bg-card">
          <CardHeader>
            <CardTitle className="text-xs text-muted-foreground uppercase tracking-wider">Seasonality Factor</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
               <div className="h-8 w-24 bg-muted animate-pulse rounded" />
            ) : (
              <div className="text-2xl font-bold text-chart-1">{trends?.seasonalityFactor.toFixed(2)}</div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Moving Average & Baseline</CardTitle>
        </CardHeader>
        <CardContent className="h-[450px]">
          {isLoading ? (
            <div className="w-full h-full flex items-center justify-center">
              <div className="animate-pulse text-muted-foreground">Calculating metrics...</div>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trends?.dataPoints || []} margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis 
                  dataKey="date" 
                  tickFormatter={(val) => format(new Date(val), "MMM dd")}
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis 
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(val) => `${(val/1000).toFixed(0)}k`}
                />
                <RechartsTooltip 
                  contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', color: 'hsl(var(--foreground))' }}
                  labelFormatter={(label) => format(new Date(label), "PP")}
                  formatter={(value: number, name: string) => [`${value.toLocaleString()} kWh`, name === 'movingAvg' ? 'Moving Avg' : 'Actual']}
                />
                <Line 
                  type="monotone" 
                  dataKey="value" 
                  stroke="hsl(var(--muted-foreground))" 
                  strokeWidth={1} 
                  dot={false}
                  strokeDasharray="4 4"
                />
                <Line 
                  type="monotone" 
                  dataKey="movingAvg" 
                  stroke="hsl(var(--chart-4))" 
                  strokeWidth={3} 
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
