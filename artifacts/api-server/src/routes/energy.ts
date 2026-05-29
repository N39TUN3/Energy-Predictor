import { Router } from "express";
import { db } from "@workspace/db";
import {
  energyRecordsTable,
  anomaliesTable,
  insertEnergyRecordSchema,
} from "@workspace/db";
import { eq, gte, lte, and, desc, sql } from "drizzle-orm";
import {
  CreateEnergyRecordBody,
  ListEnergyRecordsQueryParams,
  ListPredictionsQueryParams,
  GetEnergyRecordParams,
  GetEnergyTrendsQueryParams,
  ListEnergyBySectorQueryParams,
} from "@workspace/api-zod";

const router = Router();

router.get("/energy/records", async (req, res) => {
  try {
    const query = ListEnergyRecordsQueryParams.parse(req.query);
    const conditions = [];

    if (query.startDate) {
      conditions.push(gte(energyRecordsTable.timestamp, new Date(query.startDate)));
    }
    if (query.endDate) {
      conditions.push(lte(energyRecordsTable.timestamp, new Date(query.endDate)));
    }
    if (query.sector) {
      conditions.push(eq(energyRecordsTable.sector, query.sector));
    }

    const records = await db
      .select()
      .from(energyRecordsTable)
      .where(conditions.length ? and(...conditions) : undefined)
      .orderBy(desc(energyRecordsTable.timestamp))
      .limit(500);

    const result = records.map((r) => ({
      id: r.id,
      timestamp: r.timestamp.toISOString(),
      consumptionKwh: r.consumptionKwh,
      sector: r.sector,
      temperature: r.temperature,
      humidity: r.humidity,
      isWeekend: r.isWeekend ?? false,
      notes: r.notes,
    }));

    res.json(result);
  } catch (err) {
    req.log.error({ err }, "Failed to list energy records");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/energy/records", async (req, res) => {
  try {
    const body = CreateEnergyRecordBody.parse(req.body);
    const parsed = insertEnergyRecordSchema.parse({
      ...body,
      timestamp: new Date(body.timestamp),
    });

    const [record] = await db.insert(energyRecordsTable).values(parsed).returning();

    res.status(201).json({
      ...record,
      timestamp: record.timestamp.toISOString(),
    });
  } catch (err) {
    req.log.error({ err }, "Failed to create energy record");
    res.status(400).json({ error: "Invalid input" });
  }
});

router.get("/energy/records/:id", async (req, res) => {
  try {
    const { id } = GetEnergyRecordParams.parse({ id: Number(req.params.id) });
    const [record] = await db
      .select()
      .from(energyRecordsTable)
      .where(eq(energyRecordsTable.id, id));

    if (!record) {
      res.status(404).json({ error: "Not found" });
      return;
    }

    res.json({ ...record, timestamp: record.timestamp.toISOString() });
  } catch (err) {
    req.log.error({ err }, "Failed to get energy record");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/energy/predictions", async (req, res) => {
  try {
    const query = ListPredictionsQueryParams.parse(req.query);
    const horizon = Number(query.horizon ?? 30);
    const sectors = query.sector
      ? [query.sector]
      : ["residential", "commercial", "industrial", "transport"];

    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const historicalData = await db
      .select()
      .from(energyRecordsTable)
      .where(gte(energyRecordsTable.timestamp, thirtyDaysAgo))
      .orderBy(energyRecordsTable.timestamp);

    const predictions = [];
    const today = new Date();

    for (const sector of sectors) {
      const sectorData = historicalData.filter((r) => r.sector === sector);
      const avgKwh =
        sectorData.length > 0
          ? sectorData.reduce((sum, r) => sum + r.consumptionKwh, 0) / sectorData.length
          : 1000;

      const stdDev = sectorData.length > 1
        ? Math.sqrt(
            sectorData.reduce((sum, r) => sum + Math.pow(r.consumptionKwh - avgKwh, 2), 0) /
              sectorData.length
          )
        : avgKwh * 0.1;

      for (let i = 1; i <= horizon; i++) {
        const date = new Date(today);
        date.setDate(date.getDate() + i);
        const dayOfWeek = date.getDay();
        const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
        const weekendFactor = isWeekend ? 0.85 : 1.0;
        const seasonFactor = 1 + 0.05 * Math.sin((date.getMonth() / 12) * 2 * Math.PI);
        const noiseFactor = 1 + (Math.random() - 0.5) * 0.04;

        const predicted = avgKwh * weekendFactor * seasonFactor * noiseFactor;
        const margin = stdDev * 1.5;

        predictions.push({
          date: date.toISOString().split("T")[0],
          predictedKwh: Math.round(predicted * 100) / 100,
          confidenceLow: Math.round((predicted - margin) * 100) / 100,
          confidenceHigh: Math.round((predicted + margin) * 100) / 100,
          sector,
        });
      }
    }

    res.json(predictions);
  } catch (err) {
    req.log.error({ err }, "Failed to generate predictions");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/energy/summary", async (req, res) => {
  try {
    const now = new Date();
    const todayStart = new Date(now);
    todayStart.setHours(0, 0, 0, 0);

    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);
    const lastYearStart = new Date(now.getFullYear() - 1, now.getMonth(), 1);
    const lastYearEnd = new Date(now.getFullYear() - 1, now.getMonth() + 1, 0);

    const [todayRecords, monthRecords, lastMonthRecords, lastYearRecords, allRecords] =
      await Promise.all([
        db.select().from(energyRecordsTable).where(gte(energyRecordsTable.timestamp, todayStart)),
        db.select().from(energyRecordsTable).where(gte(energyRecordsTable.timestamp, monthStart)),
        db
          .select()
          .from(energyRecordsTable)
          .where(
            and(
              gte(energyRecordsTable.timestamp, lastMonthStart),
              lte(energyRecordsTable.timestamp, lastMonthEnd)
            )
          ),
        db
          .select()
          .from(energyRecordsTable)
          .where(
            and(
              gte(energyRecordsTable.timestamp, lastYearStart),
              lte(energyRecordsTable.timestamp, lastYearEnd)
            )
          ),
        db
          .select()
          .from(energyRecordsTable)
          .where(gte(energyRecordsTable.timestamp, new Date(Date.now() - 30 * 24 * 60 * 60 * 1000))),
      ]);

    const totalKwhToday = todayRecords.reduce((s, r) => s + r.consumptionKwh, 0);
    const totalKwhThisMonth = monthRecords.reduce((s, r) => s + r.consumptionKwh, 0);
    const totalKwhLastMonth = lastMonthRecords.reduce((s, r) => s + r.consumptionKwh, 0);
    const totalKwhLastYear = lastYearRecords.reduce((s, r) => s + r.consumptionKwh, 0);

    const avgDailyKwh = allRecords.length > 0
      ? allRecords.reduce((s, r) => s + r.consumptionKwh, 0) / 30
      : 0;

    const peakRecord = [...monthRecords].sort((a, b) => b.consumptionKwh - a.consumptionKwh)[0];

    const sectors = new Set(allRecords.map((r) => r.sector));

    const pctVsLastMonth =
      totalKwhLastMonth > 0
        ? ((totalKwhThisMonth - totalKwhLastMonth) / totalKwhLastMonth) * 100
        : 0;
    const pctVsLastYear =
      totalKwhLastYear > 0
        ? ((totalKwhThisMonth - totalKwhLastYear) / totalKwhLastYear) * 100
        : 0;

    res.json({
      totalKwhToday: Math.round(totalKwhToday * 100) / 100,
      totalKwhThisMonth: Math.round(totalKwhThisMonth * 100) / 100,
      avgDailyKwh: Math.round(avgDailyKwh * 100) / 100,
      peakKwh: peakRecord ? Math.round(peakRecord.consumptionKwh * 100) / 100 : 0,
      peakTimestamp: peakRecord ? peakRecord.timestamp.toISOString() : now.toISOString(),
      percentChangeVsLastMonth: Math.round(pctVsLastMonth * 100) / 100,
      percentChangeVsLastYear: Math.round(pctVsLastYear * 100) / 100,
      activeSectors: sectors.size,
      forecastKwhNextWeek: Math.round(avgDailyKwh * 7 * 1.02 * 100) / 100,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to get energy summary");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/energy/by-sector", async (req, res) => {
  try {
    const query = ListEnergyBySectorQueryParams.parse(req.query);
    const conditions = [];

    if (query.startDate) {
      conditions.push(gte(energyRecordsTable.timestamp, new Date(query.startDate)));
    } else {
      conditions.push(
        gte(energyRecordsTable.timestamp, new Date(Date.now() - 30 * 24 * 60 * 60 * 1000))
      );
    }
    if (query.endDate) {
      conditions.push(lte(energyRecordsTable.timestamp, new Date(query.endDate)));
    }

    const records = await db
      .select()
      .from(energyRecordsTable)
      .where(conditions.length ? and(...conditions) : undefined);

    const sectorMap = new Map<string, number[]>();
    for (const r of records) {
      const arr = sectorMap.get(r.sector) ?? [];
      arr.push(r.consumptionKwh);
      sectorMap.set(r.sector, arr);
    }

    const total = records.reduce((s, r) => s + r.consumptionKwh, 0);
    const result = [];

    for (const [sector, values] of sectorMap.entries()) {
      const sectorTotal = values.reduce((s, v) => s + v, 0);
      const avg = sectorTotal / values.length;
      const firstHalf = values.slice(0, Math.floor(values.length / 2));
      const secondHalf = values.slice(Math.floor(values.length / 2));
      const firstAvg = firstHalf.reduce((s, v) => s + v, 0) / (firstHalf.length || 1);
      const secondAvg = secondHalf.reduce((s, v) => s + v, 0) / (secondHalf.length || 1);
      const trend =
        secondAvg > firstAvg * 1.02 ? "up" : secondAvg < firstAvg * 0.98 ? "down" : "stable";

      result.push({
        sector,
        totalKwh: Math.round(sectorTotal * 100) / 100,
        percentOfTotal: total > 0 ? Math.round((sectorTotal / total) * 10000) / 100 : 0,
        avgDailyKwh: Math.round(avg * 100) / 100,
        trend,
      });
    }

    res.json(result.sort((a, b) => b.totalKwh - a.totalKwh));
  } catch (err) {
    req.log.error({ err }, "Failed to get energy by sector");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/energy/trends", async (req, res) => {
  try {
    const query = GetEnergyTrendsQueryParams.parse(req.query);
    const period = query.period ?? "month";

    const periodDays: Record<string, number> = {
      week: 7,
      month: 30,
      quarter: 90,
      year: 365,
    };
    const days = periodDays[period] ?? 30;
    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const records = await db
      .select()
      .from(energyRecordsTable)
      .where(gte(energyRecordsTable.timestamp, startDate))
      .orderBy(energyRecordsTable.timestamp);

    const byDay = new Map<string, number[]>();
    for (const r of records) {
      const day = r.timestamp.toISOString().split("T")[0];
      const arr = byDay.get(day) ?? [];
      arr.push(r.consumptionKwh);
      byDay.set(day, arr);
    }

    const dataPoints = Array.from(byDay.entries()).map(([date, vals]) => ({
      date,
      value: Math.round((vals.reduce((s, v) => s + v, 0) / vals.length) * 100) / 100,
    }));

    const windowSize = Math.max(3, Math.floor(dataPoints.length / 10));
    const withMovingAvg = dataPoints.map((pt, i) => {
      const start = Math.max(0, i - windowSize);
      const window = dataPoints.slice(start, i + 1);
      const movingAvg =
        Math.round((window.reduce((s, w) => s + w.value, 0) / window.length) * 100) / 100;
      return { ...pt, movingAvg };
    });

    const values = dataPoints.map((p) => p.value);
    const firstHalf = values.slice(0, Math.floor(values.length / 2));
    const secondHalf = values.slice(Math.floor(values.length / 2));
    const firstAvg = firstHalf.reduce((s, v) => s + v, 0) / (firstHalf.length || 1);
    const secondAvg = secondHalf.reduce((s, v) => s + v, 0) / (secondHalf.length || 1);

    const growthRate =
      firstAvg > 0 ? Math.round(((secondAvg - firstAvg) / firstAvg) * 10000) / 100 : 0;
    const overallTrend =
      growthRate > 2 ? "increasing" : growthRate < -2 ? "decreasing" : "stable";

    const seasonalityFactor = values.length > 7
      ? Math.round(
          (Math.max(...values) - Math.min(...values)) /
            (values.reduce((s, v) => s + v, 0) / values.length) *
            100
        ) / 100
      : 0;

    res.json({
      period,
      dataPoints: withMovingAvg,
      overallTrend,
      growthRate,
      seasonalityFactor,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to get energy trends");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/energy/anomalies", async (req, res) => {
  try {
    const anomalies = await db
      .select()
      .from(anomaliesTable)
      .orderBy(desc(anomaliesTable.timestamp))
      .limit(50);

    res.json(
      anomalies.map((a) => ({
        id: a.id,
        timestamp: a.timestamp.toISOString(),
        sector: a.sector,
        actualKwh: a.actualKwh,
        expectedKwh: a.expectedKwh,
        deviationPercent: a.deviationPercent,
        severity: a.severity,
        description: a.description,
      }))
    );
  } catch (err) {
    req.log.error({ err }, "Failed to list anomalies");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
