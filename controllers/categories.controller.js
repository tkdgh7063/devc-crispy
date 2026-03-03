import { StatusCodes } from "http-status-codes";
import db from "../db.js";

export const allCategories = async (req, res) => {
  try {
    const sql = `SELECT * FROM category`;
    const [rows] = await db.query(sql);

    return res.status(StatusCodes.OK).json(rows);
  } catch (e) {}
};
