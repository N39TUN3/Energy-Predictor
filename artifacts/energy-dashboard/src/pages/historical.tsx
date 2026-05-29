import { useState } from "react";
import { useListEnergyRecords, getListEnergyRecordsQueryKey, ListEnergyRecordsGranularity } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { format } from "date-fns";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer } from "recharts";

export default function Historical() {
  const [granularity, setGranularity] = useState<ListEnergyRecordsGranularity>('daily');
  const [sector, setSector] = useState<string>("all");

  const { data: records, isLoading } = useListEnergyRecords(
    { 
      granularity, 
      ...(sector !== "all" ? { sector } : {}) 
    },
    { query: { queryKey: getListEnergyRecordsQueryKey({ granularity, ...(sector !== "all" ? { sector } : {}) }) } }
  );

  return (
    <div className="space-y-6 font-mono">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h1 className="text-2xl font-bold uppercase tracking-widest text-foreground">Historical Data</h1>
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

          <Select value={granularity} onValueChange={(val: any) => setGranularity(val)}>
            <SelectTrigger className="w-[180px] bg-card border-border">
              <SelectValue placeholder="Granularity" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="hourly">Hourly</SelectItem>
              <SelectItem value="daily">Daily</SelectItem>
              <SelectItem value="monthly">Monthly</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Consumption Time Series</CardTitle>
        </CardHeader>
        <CardContent className="h-[400px]">
          {isLoading ? (
            <div className="w-full h-full flex items-center justify-center">
              <div className="animate-pulse text-muted-foreground">Loading telemetry...</div>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={records || []} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorKwh" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--chart-1))" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="hsl(var(--chart-1))" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis 
                  dataKey="timestamp" 
                  tickFormatter={(val) => format(new Date(val), granularity === 'hourly' ? "HH:mm" : "MMM dd")}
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
                  labelFormatter={(label) => format(new Date(label), "PPpp")}
                  formatter={(value: number) => [`${value.toLocaleString()} kWh`, 'Consumption']}
                />
                <Area type="monotone" dataKey="consumptionKwh" stroke="hsl(var(--chart-1))" strokeWidth={2} fillOpacity={1} fill="url(#colorKwh)" />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Data Logs</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border border-border">
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead className="text-xs uppercase tracking-wider">Timestamp</TableHead>
                  <TableHead className="text-xs uppercase tracking-wider">Sector</TableHead>
                  <TableHead className="text-xs uppercase tracking-wider text-right">Consumption (kWh)</TableHead>
                  <TableHead className="text-xs uppercase tracking-wider text-right">Temp (°C)</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">Loading...</TableCell>
                  </TableRow>
                ) : (records || []).slice(0, 10).map((record) => (
                  <TableRow key={record.id}>
                    <TableCell className="text-sm">{format(new Date(record.timestamp), "yyyy-MM-dd HH:mm:ss")}</TableCell>
                    <TableCell className="text-sm uppercase">{record.sector}</TableCell>
                    <TableCell className="text-sm text-right font-bold text-chart-1">{record.consumptionKwh.toLocaleString()}</TableCell>
                    <TableCell className="text-sm text-right">{record.temperature ?? '-'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
