import { Router, type IRouter } from "express";
import healthRouter from "./health";
import patientsRouter from "./patients";
import hospitalsRouter from "./hospitals";
import watermarksRouter from "./watermarks";
import dashboardRouter from "./dashboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use(patientsRouter);
router.use(hospitalsRouter);
router.use(watermarksRouter);
router.use(dashboardRouter);

export default router;
