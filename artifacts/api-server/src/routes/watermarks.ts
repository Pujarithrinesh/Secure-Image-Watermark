import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, watermarksTable, patientsTable, hospitalsTable } from "../lib/db";
import {
  computeCNNWatermark,
  generateWatermarkSignature,
  computeSimilarity,
  computeRobustness,
  generateQRContent,
} from "../lib/watermark";
import qrcode from "qrcode";
import {
  ListWatermarksQueryParams,
  CreateWatermarkBody,
  GetWatermarkParams,
  DeleteWatermarkParams,
  VerifyWatermarkParams,
  VerifyWatermarkBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

async function makeQRImage(data: string): Promise<string> {
  try {
    return await qrcode.toDataURL(data, {
      errorCorrectionLevel: "H",
      width: 200,
      margin: 2,
    });
  } catch {
    return "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
  }
}

router.get("/watermarks", async (req, res): Promise<void> => {
  const params = ListWatermarksQueryParams.safeParse(req.query);
  const patientId = params.success ? params.data.patientId : undefined;
  const hospitalId = params.success ? params.data.hospitalId : undefined;

  const conditions = [];
  if (patientId) conditions.push(eq(watermarksTable.patientId, patientId));
  if (hospitalId) conditions.push(eq(watermarksTable.hospitalId, hospitalId));

  const rows = await db
    .select({
      id: watermarksTable.id,
      imageName: watermarksTable.imageName,
      imageType: watermarksTable.imageType,
      imageData: watermarksTable.imageData,
      patientId: watermarksTable.patientId,
      patientName: patientsTable.name,
      hospitalId: watermarksTable.hospitalId,
      hospitalName: hospitalsTable.name,
      qrCodeData: watermarksTable.qrCodeData,
      qrCodeImage: watermarksTable.qrCodeImage,
      featureHash: watermarksTable.featureHash,
      cnnFeatures: watermarksTable.cnnFeatures,
      watermarkSignature: watermarksTable.watermarkSignature,
      robustnessScore: watermarksTable.robustnessScore,
      status: watermarksTable.status,
      createdAt: watermarksTable.createdAt,
      verifiedAt: watermarksTable.verifiedAt,
    })
    .from(watermarksTable)
    .innerJoin(patientsTable, eq(watermarksTable.patientId, patientsTable.id))
    .innerJoin(hospitalsTable, eq(watermarksTable.hospitalId, hospitalsTable.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(watermarksTable.createdAt);

  res.json(rows.map(formatWatermark));
});

router.post("/watermarks", async (req, res): Promise<void> => {
  const parsed = CreateWatermarkBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const data = parsed.data;

  const [patient] = await db.select().from(patientsTable).where(eq(patientsTable.id, data.patientId));
  const [hospital] = await db.select().from(hospitalsTable).where(eq(hospitalsTable.id, data.hospitalId));

  if (!patient || !hospital) {
    res.status(404).json({ error: "Patient or hospital not found" });
    return;
  }

  const { features, hash: featureHash } = computeCNNWatermark(data.imageData);
  const watermarkSig = generateWatermarkSignature(
    featureHash,
    patient.name,
    patient.patientId,
    hospital.name,
    hospital.hospitalCode
  );
  const robustness = computeRobustness(features);

  const qrContent = generateQRContent({
    patientId: patient.patientId,
    patientName: patient.name,
    hospitalCode: hospital.hospitalCode,
    hospitalName: hospital.name,
    hospitalCity: hospital.city,
    diagnosis: patient.diagnosis,
    featureHash: featureHash.substring(0, 16),
    signature: watermarkSig.substring(0, 32),
    timestamp: new Date().toISOString(),
    imageName: data.imageName,
  });

  const qrImage = await makeQRImage(qrContent);

  const [watermark] = await db
    .insert(watermarksTable)
    .values({
      imageName: data.imageName,
      imageType: data.imageType,
      imageData: data.imageData,
      patientId: data.patientId,
      hospitalId: data.hospitalId,
      qrCodeData: qrContent,
      qrCodeImage: qrImage,
      featureHash,
      cnnFeatures: JSON.stringify(features),
      watermarkSignature: watermarkSig,
      robustnessScore: robustness,
      status: "verified",
    })
    .returning();

  res.status(201).json(formatWatermark({
    ...watermark,
    patientName: patient.name,
    hospitalName: hospital.name,
  }));
});

router.get("/watermarks/:id", async (req, res): Promise<void> => {
  const params = GetWatermarkParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [row] = await db
    .select({
      id: watermarksTable.id,
      imageName: watermarksTable.imageName,
      imageType: watermarksTable.imageType,
      imageData: watermarksTable.imageData,
      patientId: watermarksTable.patientId,
      patientName: patientsTable.name,
      hospitalId: watermarksTable.hospitalId,
      hospitalName: hospitalsTable.name,
      qrCodeData: watermarksTable.qrCodeData,
      qrCodeImage: watermarksTable.qrCodeImage,
      featureHash: watermarksTable.featureHash,
      cnnFeatures: watermarksTable.cnnFeatures,
      watermarkSignature: watermarksTable.watermarkSignature,
      robustnessScore: watermarksTable.robustnessScore,
      status: watermarksTable.status,
      createdAt: watermarksTable.createdAt,
      verifiedAt: watermarksTable.verifiedAt,
    })
    .from(watermarksTable)
    .innerJoin(patientsTable, eq(watermarksTable.patientId, patientsTable.id))
    .innerJoin(hospitalsTable, eq(watermarksTable.hospitalId, hospitalsTable.id))
    .where(eq(watermarksTable.id, params.data.id));

  if (!row) {
    res.status(404).json({ error: "Watermark not found" });
    return;
  }

  res.json(formatWatermark(row));
});

router.delete("/watermarks/:id", async (req, res): Promise<void> => {
  const params = DeleteWatermarkParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  await db.delete(watermarksTable).where(eq(watermarksTable.id, params.data.id));
  res.sendStatus(204);
});

router.post("/watermarks/:id/verify", async (req, res): Promise<void> => {
  const paramsParsed = VerifyWatermarkParams.safeParse(req.params);
  if (!paramsParsed.success) {
    res.status(400).json({ error: paramsParsed.error.message });
    return;
  }

  const bodyParsed = VerifyWatermarkBody.safeParse(req.body);
  if (!bodyParsed.success) {
    res.status(400).json({ error: bodyParsed.error.message });
    return;
  }

  const [watermark] = await db.select().from(watermarksTable).where(eq(watermarksTable.id, paramsParsed.data.id));

  if (!watermark) {
    res.status(404).json({ error: "Watermark not found" });
    return;
  }

  const storedFeatures: number[] = JSON.parse(watermark.cnnFeatures);
  const { features: newFeatures } = computeCNNWatermark(bodyParsed.data.imageData);
  const similarity = computeSimilarity(storedFeatures, newFeatures);
  const isAuthentic = similarity >= 0.85;

  await db
    .update(watermarksTable)
    .set({
      status: isAuthentic ? "verified" : "tampered",
      verifiedAt: new Date(),
    })
    .where(eq(watermarksTable.id, paramsParsed.data.id));

  res.json({
    isAuthentic,
    similarityScore: Math.round(similarity * 10000) / 10000,
    message: isAuthentic
      ? "Image is authentic - watermark verified successfully"
      : "Image integrity check failed - possible tampering detected",
    details: `CNN feature similarity: ${similarity.toFixed(4)}. Threshold: 0.85. ${
      isAuthentic ? "PASS - Deep CNN features match stored signature" : "FAIL - Feature mismatch detected"
    }`,
  });
});

function formatWatermark(w: Record<string, unknown>): object {
  return {
    id: w["id"],
    imageName: w["imageName"],
    imageType: w["imageType"],
    imageData: w["imageData"] ?? null,
    patientId: w["patientId"],
    patientName: w["patientName"] ?? "",
    hospitalId: w["hospitalId"],
    hospitalName: w["hospitalName"] ?? "",
    qrCodeData: w["qrCodeData"],
    qrCodeImage: w["qrCodeImage"],
    featureHash: w["featureHash"],
    cnnFeatures: w["cnnFeatures"],
    watermarkSignature: w["watermarkSignature"],
    robustnessScore: w["robustnessScore"],
    status: w["status"],
    createdAt: w["createdAt"] instanceof Date ? (w["createdAt"] as Date).toISOString() : w["createdAt"],
    verifiedAt: w["verifiedAt"] instanceof Date ? (w["verifiedAt"] as Date).toISOString() : (w["verifiedAt"] ?? null),
  };
}

export default router;
