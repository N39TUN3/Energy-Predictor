import { pgTable, serial, text, real, timestamp, boolean, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const energyRecordsTable = pgTable("energy_records", {
  id: serial("id").primaryKey(),
  timestamp: timestamp("timestamp", { withTimezone: true }).notNull(),
  consumptionKwh: real("consumption_kwh").notNull(),
  sector: text("sector").notNull(),
  temperature: real("temperature"),
  humidity: real("humidity"),
  isWeekend: boolean("is_weekend").default(false),
  notes: text("notes"),
});

export const insertEnergyRecordSchema = createInsertSchema(energyRecordsTable).omit({ id: true });
export type InsertEnergyRecord = z.infer<typeof insertEnergyRecordSchema>;
export type EnergyRecord = typeof energyRecordsTable.$inferSelect;

export const anomaliesTable = pgTable("anomalies", {
  id: serial("id").primaryKey(),
  timestamp: timestamp("timestamp", { withTimezone: true }).notNull(),
  sector: text("sector").notNull(),
  actualKwh: real("actual_kwh").notNull(),
  expectedKwh: real("expected_kwh").notNull(),
  deviationPercent: real("deviation_percent").notNull(),
  severity: text("severity").notNull(),
  description: text("description"),
  energyRecordId: integer("energy_record_id").references(() => energyRecordsTable.id),
});

export const insertAnomalySchema = createInsertSchema(anomaliesTable).omit({ id: true });
export type InsertAnomaly = z.infer<typeof insertAnomalySchema>;
export type Anomaly = typeof anomaliesTable.$inferSelect;
