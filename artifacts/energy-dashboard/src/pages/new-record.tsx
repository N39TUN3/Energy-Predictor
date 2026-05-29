import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useLocation } from "wouter";
import { useCreateEnergyRecord, getListEnergyRecordsQueryKey, getGetEnergySummaryQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Terminal, Save } from "lucide-react";

const recordSchema = z.object({
  timestamp: z.string().min(1, "Timestamp is required"),
  consumptionKwh: z.coerce.number().min(0, "Must be positive"),
  sector: z.string().min(1, "Sector is required"),
  temperature: z.coerce.number().optional().nullable(),
  humidity: z.coerce.number().optional().nullable(),
  isWeekend: z.boolean().default(false),
  notes: z.string().optional().nullable(),
});

export default function NewRecord() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const createRecord = useCreateEnergyRecord();

  const form = useForm<z.infer<typeof recordSchema>>({
    resolver: zodResolver(recordSchema),
    defaultValues: {
      timestamp: new Date().toISOString().slice(0, 16),
      consumptionKwh: 0,
      sector: "",
      isWeekend: false,
      notes: "",
    },
  });

  const onSubmit = (values: z.infer<typeof recordSchema>) => {
    createRecord.mutate(
      { data: { ...values, timestamp: new Date(values.timestamp).toISOString() } },
      {
        onSuccess: () => {
          toast({
            title: "Record Inserted",
            description: "Data has been successfully logged to the main database.",
          });
          queryClient.invalidateQueries({ queryKey: getListEnergyRecordsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetEnergySummaryQueryKey() });
          setLocation("/historical");
        },
        onError: (err) => {
          toast({
            title: "Insertion Failed",
            description: "Failed to log record to the database.",
            variant: "destructive",
          });
        }
      }
    );
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 font-mono">
      <div className="flex items-center space-x-3 mb-8">
        <Terminal className="w-8 h-8 text-primary" />
        <h1 className="text-2xl font-bold uppercase tracking-widest text-foreground">Manual Data Entry</h1>
      </div>

      <Card className="border-border bg-card">
        <CardHeader className="border-b border-border bg-muted/20">
          <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">New Telemetry Record</CardTitle>
          <CardDescription className="text-xs font-mono">Inject a custom load record directly into the historical dataset.</CardDescription>
        </CardHeader>
        <CardContent className="pt-6">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="timestamp"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs uppercase tracking-wider text-muted-foreground">Timestamp</FormLabel>
                      <FormControl>
                        <Input type="datetime-local" className="bg-background border-input font-mono" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="sector"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs uppercase tracking-wider text-muted-foreground">Sector</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger className="bg-background border-input font-mono uppercase">
                            <SelectValue placeholder="Select Sector" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="residential">Residential</SelectItem>
                          <SelectItem value="commercial">Commercial</SelectItem>
                          <SelectItem value="industrial">Industrial</SelectItem>
                          <SelectItem value="transport">Transport</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="consumptionKwh"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs uppercase tracking-wider text-muted-foreground">Consumption (kWh)</FormLabel>
                      <FormControl>
                        <Input type="number" step="0.1" className="bg-background border-input font-mono" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="temperature"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs uppercase tracking-wider text-muted-foreground">Temperature (°C)</FormLabel>
                      <FormControl>
                        <Input type="number" step="0.1" className="bg-background border-input font-mono" value={field.value ?? ''} onChange={(e) => field.onChange(e.target.value ? parseFloat(e.target.value) : null)} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="humidity"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs uppercase tracking-wider text-muted-foreground">Humidity (%)</FormLabel>
                      <FormControl>
                        <Input type="number" step="1" className="bg-background border-input font-mono" value={field.value ?? ''} onChange={(e) => field.onChange(e.target.value ? parseFloat(e.target.value) : null)} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="isWeekend"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border border-border p-4 bg-muted/10">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        className="data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                      />
                    </FormControl>
                    <div className="space-y-1 leading-none">
                      <FormLabel className="text-sm uppercase tracking-wider">
                        Weekend Flag
                      </FormLabel>
                      <p className="text-xs text-muted-foreground">
                        Mark this record as occurring on a weekend or public holiday.
                      </p>
                    </div>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs uppercase tracking-wider text-muted-foreground">Operator Notes (Optional)</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Log any context regarding this specific measurement..." 
                        className="bg-background border-input font-mono min-h-[100px]" 
                        value={field.value || ''} 
                        onChange={field.onChange} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex justify-end pt-4 border-t border-border">
                <Button 
                  type="submit" 
                  disabled={createRecord.isPending}
                  className="w-full sm:w-auto"
                >
                  {createRecord.isPending ? "Transmitting..." : (
                    <>
                      <Save className="w-4 h-4 mr-2" />
                      Commit Record
                    </>
                  )}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
