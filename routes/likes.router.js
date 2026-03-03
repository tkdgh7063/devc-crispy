import { Router } from "express";
import { toggleLike } from "../controllers/likes.controller.js";

const router = Router();

router.post("/:bookId", toggleLike);

export default router;
