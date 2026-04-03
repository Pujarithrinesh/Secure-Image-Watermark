import { Router, type IRouter } from "express";
import { eq, ilike, or } from "drizzle-orm";
import { db, patientsTable, hospitalsTable } from "../lib/db";
import {
  ListPatientsQueryParams,
  CreatePatientBody,
  GetPatientParams,
  UpdatePatientParams,
  UpdatePatientBody,
  DeletePatientParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/patients", async (req, res): Promise<void> => {
  const params = ListPatientsQueryParams.safeParse(req.query);
  const search = params.success ? params.data.search : undefined;

  const rows = await db
    .select({
      id: patientsTable.id,
      name: patientsTable.name,
      patientId: patientsTable.patientId,
      age: patientsTable.age,
      gender: patientsTable.gender,
      bloodGroup: patientsTable.bloodGroup,
      diagnosis: patientsTable.diagnosis,
      phone: patientsTable.phone,
      email: patientsTable.email,
      address: patientsTable.address,
      hospitalId: patientsTable.hospitalId,
      hospitalName: hospitalsTable.name,
      createdAt: patientsTable.createdAt,
      updatedAt: patientsTable.updatedAt,
    })
    .from(patientsTable)
    .leftJoin(hospitalsTable, eq(patientsTable.hospitalId, hospitalsTable.id))
    .where(
      search
        ? or(
            ilike(patientsTable.name, `%${search}%`),
            ilike(patientsTable.patientId, `%${search}%`),
            ilike(patientsTable.diagnosis, `%${search}%`)
          )
        : undefined
    )
    .orderBy(patientsTable.createdAt);

  res.json(rows.map(formatPatient));
});

router.post("/patients", async (req, res): Promise<void> => {
  const parsed = CreatePatientBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const data = parsed.data;

  try {
    const [patient] = await db
      .insert(patientsTable)
      .values({
        name: data.name,
        patientId: data.patientId,
        age: data.age,
        gender: data.gender,
        bloodGroup: data.bloodGroup,
        diagnosis: data.diagnosis,
        phone: data.phone,
        email: data.email ?? null,
        address: data.address,
        hospitalId: data.hospitalId ?? null,
      })
      .returning();

    const hospitalName = patient.hospitalId
      ? (await db.select({ name: hospitalsTable.name }).from(hospitalsTable).where(eq(hospitalsTable.id, patient.hospitalId)))[0]?.name ?? null
      : null;

    res.status(201).json(formatPatient({ ...patient, hospitalName }));
  } catch (err: unknown) {
    req.log.error({ err }, "Failed to create patient");
    res.status(400).json({ error: err instanceof Error ? err.message : "Failed to create patient" });
  }
});

router.get("/patients/:id", async (req, res): Promise<void> => {
  const params = GetPatientParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [row] = await db
    .select({
      id: patientsTable.id,
      name: patientsTable.name,
      patientId: patientsTable.patientId,
      age: patientsTable.age,
      gender: patientsTable.gender,
      bloodGroup: patientsTable.bloodGroup,
      diagnosis: patientsTable.diagnosis,
      phone: patientsTable.phone,
      email: patientsTable.email,
      address: patientsTable.address,
      hospitalId: patientsTable.hospitalId,
      hospitalName: hospitalsTable.name,
      createdAt: patientsTable.createdAt,
      updatedAt: patientsTable.updatedAt,
    })
    .from(patientsTable)
    .leftJoin(hospitalsTable, eq(patientsTable.hospitalId, hospitalsTable.id))
    .where(eq(patientsTable.id, params.data.id));

  if (!row) {
    res.status(404).json({ error: "Patient not found" });
    return;
  }

  res.json(formatPatient(row));
});

router.put("/patients/:id", async (req, res): Promise<void> => {
  const paramsParsed = UpdatePatientParams.safeParse(req.params);
  if (!paramsParsed.success) {
    res.status(400).json({ error: paramsParsed.error.message });
    return;
  }

  const bodyParsed = UpdatePatientBody.safeParse(req.body);
  if (!bodyParsed.success) {
    res.status(400).json({ error: bodyParsed.error.message });
    return;
  }

  const data = bodyParsed.data;
  const [patient] = await db
    .update(patientsTable)
    .set({
      name: data.name,
      patientId: data.patientId,
      age: data.age,
      gender: data.gender,
      bloodGroup: data.bloodGroup,
      diagnosis: data.diagnosis,
      phone: data.phone,
      email: data.email ?? null,
      address: data.address,
      hospitalId: data.hospitalId ?? null,
    })
    .where(eq(patientsTable.id, paramsParsed.data.id))
    .returning();

  if (!patient) {
    res.status(404).json({ error: "Patient not found" });
    return;
  }

  const hospitalName = patient.hospitalId
    ? (await db.select({ name: hospitalsTable.name }).from(hospitalsTable).where(eq(hospitalsTable.id, patient.hospitalId)))[0]?.name ?? null
    : null;

  res.json(formatPatient({ ...patient, hospitalName }));
});

router.delete("/patients/:id", async (req, res): Promise<void> => {
  const params = DeletePatientParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  await db.delete(patientsTable).where(eq(patientsTable.id, params.data.id));
  res.sendStatus(204);
});

function formatPatient(p: Record<string, unknown>): object {
  return {
    id: p["id"],
    name: p["name"],
    patientId: p["patientId"],
    age: p["age"],
    gender: p["gender"],
    bloodGroup: p["bloodGroup"],
    diagnosis: p["diagnosis"],
    phone: p["phone"],
    email: p["email"] ?? null,
    address: p["address"],
    hospitalId: p["hospitalId"] ?? null,
    hospitalName: p["hospitalName"] ?? null,
    createdAt: p["createdAt"] instanceof Date ? p["createdAt"].toISOString() : p["createdAt"],
    updatedAt: p["updatedAt"] instanceof Date ? (p["updatedAt"] as Date).toISOString() : p["updatedAt"],
  };
}

export default router;
