import { Router } from "express";
import { getSampleMessage } from "../controllers/sample.controller.js";

const router = Router();

router.route("/").get(getSampleMessage);

export default router;