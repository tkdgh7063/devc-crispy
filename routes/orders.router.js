import { Router } from "express";
import {
  createOrder,
  getOrderDetails,
  getOrderList,
} from "../controllers/orders.controller.js";

const router = Router();

router.route("/").get(getOrderList).post(createOrder);

router.get("/:orderId", getOrderDetails);

export default router;
