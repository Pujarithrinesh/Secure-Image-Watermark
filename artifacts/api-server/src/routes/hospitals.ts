import { Router, type IRouter } from "express";
import { eq, ilike, or } from "drizzle-orm";
import { db, hospitalsTable } from "../lib/db";
import {
  ListHospitalsQueryParams,
  CreateHospitalBody,
  GetHospitalParams,
  UpdateHospitalParams,
  UpdateHospitalBody,
  DeleteHospitalParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/hospitals", async (req, res): Promise<void> => {
  const params = ListHospitalsQueryParams.safeParse(req.query);
  const search = params.success ? params.data.search : undefined;

  const rows = await db
    .select()
    .from(hospitalsTable)
    .where(
      search
        ? or(
            ilike(hospitalsTable.name, `%${search}%`),
            ilike(hospitalsTable.city, `%${search}%`),
            ilike(hospitalsTable.hospitalCode, `%${search}%`)
          )
        : undefined
    )
    .orderBy(hospitalsTable.createdAt);

  res.json(rows.map(formatHospital));
});

router.post("/hospitals", async (req, res): Promise<void> => {
  const parsed = CreateHospitalBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const data = parsed.data;
  try {
    const [hospital] = await db
      .insert(hospitalsTable)
      .values({
        name: data.name,
        hospitalCode: data.hospitalCode,
        type: data.type,
        address: data.address,
        city: data.city,
        state: data.state,
        country: data.country,
        pincode: data.pincode,
        phone: data.phone,
        email: data.email,
        latitude: data.latitude ?? null,
        longitude: data.longitude ?? null,
        specializations: data.specializations,
        totalBeds: data.totalBeds ?? null,
      })
      .returning();

    res.status(201).json(formatHospital(hospital));
  } catch (err: unknown) {
    req.log.error({ err }, "Failed to create hospital");
    res.status(400).json({ error: err instanceof Error ? err.message : "Failed to create hospital" });
  }
});

router.get("/hospitals/:id", async (req, res): Promise<void> => {
  const params = GetHospitalParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [hospital] = await db.select().from(hospitalsTable).where(eq(hospitalsTable.id, params.data.id));

  if (!hospital) {
    res.status(404).json({ error: "Hospital not found" });
    return;
  }

  res.json(formatHospital(hospital));
});

router.put("/hospitals/:id", async (req, res): Promise<void> => {
  const paramsParsed = UpdateHospitalParams.safeParse(req.params);
  if (!paramsParsed.success) {
    res.status(400).json({ error: paramsParsed.error.message });
    return;
  }

  const bodyParsed = UpdateHospitalBody.safeParse(req.body);
  if (!bodyParsed.success) {
    res.status(400).json({ error: bodyParsed.error.message });
    return;
  }

  const data = bodyParsed.data;
  const [hospital] = await db
    .update(hospitalsTable)
    .set({
      name: data.name,
      hospitalCode: data.hospitalCode,
      type: data.type,
      address: data.address,
      city: data.city,
      state: data.state,
      country: data.country,
      pincode: data.pincode,
      phone: data.phone,
      email: data.email,
      latitude: data.latitude ?? null,
      longitude: data.longitude ?? null,
      specializations: data.specializations,
      totalBeds: data.totalBeds ?? null,
    })
    .where(eq(hospitalsTable.id, paramsParsed.data.id))
    .returning();

  if (!hospital) {
    res.status(404).json({ error: "Hospital not found" });
    return;
  }

  res.json(formatHospital(hospital));
});

router.delete("/hospitals/:id", async (req, res): Promise<void> => {
  const params = DeleteHospitalParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  await db.delete(hospitalsTable).where(eq(hospitalsTable.id, params.data.id));
  res.sendStatus(204);
});

function formatHospital(h: Record<string, unknown>): object {
  return {
    id: h["id"],
    name: h["name"],
    hospitalCode: h["hospitalCode"],
    type: h["type"],
    address: h["address"],
    city: h["city"],
    state: h["state"],
    country: h["country"],
    pincode: h["pincode"],
    phone: h["phone"],
    email: h["email"],
    latitude: h["latitude"] ?? null,
    longitude: h["longitude"] ?? null,
    specializations: h["specializations"],
    totalBeds: h["totalBeds"] ?? null,
    createdAt: h["createdAt"] instanceof Date ? (h["createdAt"] as Date).toISOString() : h["createdAt"],
    updatedAt: h["updatedAt"] instanceof Date ? (h["updatedAt"] as Date).toISOString() : h["updatedAt"],
  };
}

export default router;
