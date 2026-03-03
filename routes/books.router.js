import { Router } from "express";
import { allBooks, bookDetail } from "../controllers/books.controller.js";

const router = Router();

router.get("/", allBooks);

router.get("/:bookId", bookDetail);

export default router;
