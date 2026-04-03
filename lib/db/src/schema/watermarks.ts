import { pgTable, text, serial, timestamp, integer, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { patientsTable } from "./patients";
import { hospitalsTable } from "./hospitals";

export const watermarksTable = pgTable("watermarks", {
  id: serial("id").primaryKey(),
  imageName: text("image_name").notNull(),
  imageType: text("image_type").notNull(),
  imageData: text("image_data"),
  patientId: integer("patient_id").notNull().references(() => patientsTable.id),
  hospitalId: integer("hospital_id").notNull().references(() => hospitalsTable.id),
  qrCodeData: text("qr_code_data").notNull(),
  qrCodeImage: text("qr_code_image").notNull(),
  featureHash: text("feature_hash").notNull(),
  cnnFeatures: text("cnn_features").notNull(),
  watermarkSignature: text("watermark_signature").notNull(),
  robustnessScore: real("robustness_score").notNull(),
  status: text("status").notNull().default("pending"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  verifiedAt: timestamp("verified_at", { withTimezone: true }),
});

export const insertWatermarkSchema = createInsertSchema(watermarksTable).omit({
  id: true,
  createdAt: true,
  verifiedAt: true,
});
export type InsertWatermark = z.infer<typeof insertWatermarkSchema>;
export type Watermark = typeof watermarksTable.$inferSelect;
