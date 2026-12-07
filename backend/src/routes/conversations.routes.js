import { Router } from "express";
import * as ctrl from "../controllers/chat.controller.js";

const router = Router();
router.get("/", ctrl.list);
router.get("/:id", ctrl.get);
router.delete("/:id", ctrl.remove);
export default router;
