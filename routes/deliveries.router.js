import { Router } from "express";
import {
  createDelivery,
  getDeliveryDetails,
  getDeliveryList,
} from "../controllers/deliveries.controller.js";

const router = Router();

router.route("/").get(getDeliveryList).post(createDelivery);

router.get("/:deliveryId", getDeliveryDetails);

export default router;
