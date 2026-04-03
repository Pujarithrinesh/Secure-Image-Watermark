import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
import { db, watermarksTable, patientsTable, hospitalsTable } from "../lib/db";

const router: IRouter = Router();

router.get("/dashboard/stats", async (_req, res): Promise<void> => {
  const [patientCount] = await db.select({ count: sql<number>`count(*)::int` }).from(patientsTable);
  const [hospitalCount] = await db.select({ count: sql<number>`count(*)::int` }).from(hospitalsTable);
  const [watermarkCount] = await db.select({ count: sql<number>`count(*)::int` }).from(watermarksTable);
  const [verifiedCount] = await db.select({ count: sql<number>`count(*)::int` }).from(watermarksTable).where(eq(watermarksTable.status, "verified"));
  const [pendingCount] = await db.select({ count: sql<number>`count(*)::int` }).from(watermarksTable).where(eq(watermarksTable.status, "pending"));
  const [avgRobustness] = await db.select({ avg: sql<number>`coalesce(avg(robustness_score), 0)` }).from(watermarksTable);

  res.json({
    totalPatients: patientCount?.count ?? 0,
    totalHospitals: hospitalCount?.count ?? 0,
    totalWatermarks: watermarkCount?.count ?? 0,
    verifiedWatermarks: verifiedCount?.count ?? 0,
    pendingVerification: pendingCount?.count ?? 0,
    averageRobustness: Math.round((avgRobustness?.avg ?? 0) * 10000) / 10000,
  });
});

router.get("/dashboard/recent-activity", async (_req, res): Promise<void> => {
  const rows = await db
    .select({
      id: watermarksTable.id,
      imageName: watermarksTable.imageName,
      patientName: patientsTable.name,
      hospitalName: hospitalsTable.name,
      status: watermarksTable.status,
      createdAt: watermarksTable.createdAt,
    })
    .from(watermarksTable)
    .innerJoin(patientsTable, eq(watermarksTable.patientId, patientsTable.id))
    .innerJoin(hospitalsTable, eq(watermarksTable.hospitalId, hospitalsTable.id))
    .orderBy(watermarksTable.createdAt)
    .limit(10);

  res.json(rows.map((r) => ({
    id: r.id,
    action: "Watermark Generated",
    imageName: r.imageName,
    patientName: r.patientName,
    hospitalName: r.hospitalName,
    status: r.status,
    createdAt: r.createdAt instanceof Date ? r.createdAt.toISOString() : r.createdAt,
  })));
});

export default router;
