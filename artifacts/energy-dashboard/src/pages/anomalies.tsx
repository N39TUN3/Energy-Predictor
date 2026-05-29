import { useListAnomalies, getListAnomaliesQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { AlertTriangle, AlertCircle, ShieldAlert } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export default function Anomalies() {
  const { data: anomalies, isLoading } = useListAnomalies({
    query: { queryKey: getListAnomaliesQueryKey() }
  });

  const getSeverityColor = (severity: string) => {
    switch(severity) {
      case 'high': return 'text-destructive';
      case 'medium': return 'text-chart-4';
      case 'low': return 'text-chart-2';
      default: return 'text-muted-foreground';
    }
  };

  const getSeverityBg = (severity: string) => {
    switch(severity) {
      case 'high': return 'bg-destructive/10 border-destructive/20 text-destructive';
      case 'medium': return 'bg-chart-4/10 border-chart-4/20 text-chart-4';
      case 'low': return 'bg-chart-2/10 border-chart-2/20 text-chart-2';
      default: return 'bg-muted border-border text-muted-foreground';
    }
  };

  const getSeverityIcon = (severity: string) => {
    switch(severity) {
      case 'high': return <ShieldAlert className="w-5 h-5" />;
      case 'medium': return <AlertTriangle className="w-5 h-5" />;
      case 'low': return <AlertCircle className="w-5 h-5" />;
      default: return <AlertCircle className="w-5 h-5" />;
    }
  }

  const highCount = anomalies?.filter(a => a.severity === 'high').length || 0;
  const mediumCount = anomalies?.filter(a => a.severity === 'medium').length || 0;
  const lowCount = anomalies?.filter(a => a.severity === 'low').length || 0;

  return (
    <div className="space-y-6 font-mono">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h1 className="text-2xl font-bold uppercase tracking-widest text-foreground flex items-center">
          <AlertTriangle className="mr-3 text-destructive" /> Detection Logs
        </h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="border-destructive/30 bg-destructive/5">
          <CardContent className="p-6 flex items-center justify-between">
            <div>
              <div className="text-xs font-bold text-destructive uppercase tracking-widest mb-1">Critical Deviations</div>
              <div className="text-3xl font-bold text-destructive">{highCount}</div>
            </div>
            <ShieldAlert className="w-10 h-10 text-destructive/50" />
          </CardContent>
        </Card>
        <Card className="border-chart-4/30 bg-chart-4/5">
          <CardContent className="p-6 flex items-center justify-between">
            <div>
              <div className="text-xs font-bold text-chart-4 uppercase tracking-widest mb-1">Warnings</div>
              <div className="text-3xl font-bold text-chart-4">{mediumCount}</div>
            </div>
            <AlertTriangle className="w-10 h-10 text-chart-4/50" />
          </CardContent>
        </Card>
        <Card className="border-chart-2/30 bg-chart-2/5">
          <CardContent className="p-6 flex items-center justify-between">
            <div>
              <div className="text-xs font-bold text-chart-2 uppercase tracking-widest mb-1">Minor Variances</div>
              <div className="text-3xl font-bold text-chart-2">{lowCount}</div>
            </div>
            <AlertCircle className="w-10 h-10 text-chart-2/50" />
          </CardContent>
        </Card>
      </div>

      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Event Stream</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border border-border">
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead className="text-xs uppercase tracking-wider w-[180px]">Timestamp</TableHead>
                  <TableHead className="text-xs uppercase tracking-wider">Severity</TableHead>
                  <TableHead className="text-xs uppercase tracking-wider">Sector</TableHead>
                  <TableHead className="text-xs uppercase tracking-wider text-right">Deviation</TableHead>
                  <TableHead className="text-xs uppercase tracking-wider text-right">Actual / Expected</TableHead>
                  <TableHead className="text-xs uppercase tracking-wider">Description</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-12 text-muted-foreground">Scanning logs...</TableCell>
                  </TableRow>
                ) : anomalies?.length === 0 ? (
                   <TableRow>
                    <TableCell colSpan={6} className="text-center py-12 text-muted-foreground">No anomalies detected. System operating within parameters.</TableCell>
                  </TableRow>
                ) : (anomalies || []).map((anomaly) => (
                  <TableRow key={anomaly.id}>
                    <TableCell className="text-sm">{format(new Date(anomaly.timestamp), "yyyy-MM-dd HH:mm")}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={`${getSeverityBg(anomaly.severity)} uppercase text-[10px]`}>
                        {anomaly.severity}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm uppercase font-bold text-primary">{anomaly.sector}</TableCell>
                    <TableCell className={`text-sm text-right font-bold ${getSeverityColor(anomaly.severity)}`}>
                      {anomaly.deviationPercent > 0 ? '+' : ''}{anomaly.deviationPercent}%
                    </TableCell>
                    <TableCell className="text-sm text-right">
                      {anomaly.actualKwh.toLocaleString()} / <span className="text-muted-foreground">{anomaly.expectedKwh.toLocaleString()}</span>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground truncate max-w-[200px]" title={anomaly.description || ""}>
                      {anomaly.description || "-"}
                    </TableCell>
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
