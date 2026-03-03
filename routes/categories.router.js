import { Router } from "express";
import { allCategories } from "../controllers/categories.controller.js";

const router = Router();

router.get("/", allCategories);

export default router;
