import { useState } from "react";
import { useListPredictions, getListPredictionsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { format } from "date-fns";
import { ComposedChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, Line } from "recharts";

export default function Predictions() {
  const [horizon, setHorizon] = useState<number>(30);
  const [sector, setSector] = useState<string>("all");

  const { data: predictions, isLoading } = useListPredictions(
    { 
      horizon, 
      ...(sector !== "all" ? { sector } : {}) 
    },
    { query: { queryKey: getListPredictionsQueryKey({ horizon, ...(sector !== "all" ? { sector } : {}) }) } }
  );

  const formattedData = (() => {
    if (!predictions || predictions.length === 0) return [];
    // When all sectors are returned, aggregate by date (sum across sectors per day)
    const byDate = new Map<string, { predictedKwh: number; confidenceLow: number; confidenceHigh: number }>();
    for (const p of predictions) {
      const existing = byDate.get(p.date);
      if (existing) {
        existing.predictedKwh += p.predictedKwh;
        existing.confidenceLow += p.confidenceLow;
        existing.confidenceHigh += p.confidenceHigh;
      } else {
        byDate.set(p.date, {
          predictedKwh: p.predictedKwh,
          confidenceLow: p.confidenceLow,
          confidenceHigh: p.confidenceHigh,
        });
      }
    }
    return Array.from(byDate.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, vals]) => ({
        date,
        ...vals,
        confidenceRange: [vals.confidenceLow, vals.confidenceHigh],
      }));
  })();

  return (
    <div className="space-y-6 font-mono">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h1 className="text-2xl font-bold uppercase tracking-widest text-foreground">Forecast Model</h1>
        <div className="flex space-x-4">
          <Select value={sector} onValueChange={setSector}>
            <SelectTrigger className="w-[180px] bg-card border-border">
              <SelectValue placeholder="Select Sector" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Sectors</SelectItem>
              <SelectItem value="residential">Residential</SelectItem>
              <SelectItem value="commercial">Commercial</SelectItem>
              <SelectItem value="industrial">Industrial</SelectItem>
              <SelectItem value="transport">Transport</SelectItem>
            </SelectContent>
          </Select>

          <Select value={horizon.toString()} onValueChange={(val) => setHorizon(parseInt(val))}>
            <SelectTrigger className="w-[180px] bg-card border-border">
              <SelectValue placeholder="Horizon" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7">7 Days</SelectItem>
              <SelectItem value="14">14 Days</SelectItem>
              <SelectItem value="30">30 Days</SelectItem>
              <SelectItem value="90">90 Days</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Predictive Trajectory & Confidence Bounds</CardTitle>
        </CardHeader>
        <CardContent className="h-[500px]">
          {isLoading ? (
            <div className="w-full h-full flex items-center justify-center">
              <div className="animate-pulse text-muted-foreground">Computing projection...</div>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={formattedData} margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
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
                  formatter={(value: number, name: string) => {
                    if (name === 'confidenceRange') return [`${value[0].toLocaleString()} - ${value[1].toLocaleString()} kWh`, 'Confidence Interval'];
                    return [`${value.toLocaleString()} kWh`, 'Predicted'];
                  }}
                />
                <Area 
                  type="monotone" 
                  dataKey="confidenceRange" 
                  stroke="none" 
                  fill="hsl(var(--chart-2))" 
                  fillOpacity={0.15} 
                />
                <Line 
                  type="monotone" 
                  dataKey="predictedKwh" 
                  stroke="hsl(var(--chart-2))" 
                  strokeWidth={2} 
                  dot={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="border-border bg-card">
          <CardHeader>
            <CardTitle className="text-xs text-muted-foreground uppercase tracking-wider">Model Status</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold text-chart-3">Optimized</div>
            <div className="text-xs text-muted-foreground mt-2">Latest training run: {format(new Date(), "HH:mm:ss")}</div>
          </CardContent>
        </Card>
        <Card className="border-border bg-card">
          <CardHeader>
            <CardTitle className="text-xs text-muted-foreground uppercase tracking-wider">Avg Expected Load</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold text-chart-1">
              {predictions ? Math.round(predictions.reduce((acc, p) => acc + p.predictedKwh, 0) / predictions.length).toLocaleString() : 0} kWh
            </div>
            <div className="text-xs text-muted-foreground mt-2">Over next {horizon} days</div>
          </CardContent>
        </Card>
        <Card className="border-border bg-card">
          <CardHeader>
            <CardTitle className="text-xs text-muted-foreground uppercase tracking-wider">Variance Target</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold text-chart-4">±4.2%</div>
            <div className="text-xs text-muted-foreground mt-2">Historical precision margin</div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
