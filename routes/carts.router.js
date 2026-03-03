import { Router } from "express";
import {
  addItemToCart,
  deleteItem,
  getCart,
} from "../controllers/carts.controller.js";

const router = Router();

router.route("/").get(getCart).post(addItemToCart);

router.delete("/:cartItemId", deleteItem);

export default router;
