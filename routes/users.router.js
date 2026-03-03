import { Router } from "express";
import {
  join,
  login,
  passwordReset,
  passwordResetRequest,
} from "../controllers/users.controller.js";

const router = Router();

router.post("/join", join);

router.post("/login", login);

router.route("/reset").post(passwordResetRequest).put(passwordReset);

export default router;
