import { StatusCodes } from "http-status-codes";
import db from "../db.js";

export const toggleLike = async (req, res) => {
  const bookId = Number(req.params.bookId);
  if (isNaN(bookId)) {
    // not a number
    return res.status(StatusCodes.BAD_REQUEST).json("올바른 ID 입력");
  }

  // const userId = req.headers.authorization;
  const userId = 4;
  if (!userId) {
    return res.status(StatusCodes.UNAUTHORIZED).end();
  }

  try {
    let sql = `SELECT * FROM book_likes WHERE user_id=? AND book_id=?`;
    const values = [userId, bookId];

    const [like] = await db.query(sql, values);

    let isLiked;
    if (like.length > 0) {
      // 좋아요가 존재
      // 좋아요 삭제
      const sql = `DELETE FROM book_likes WHERE user_id=? AND book_id=?`;
      const [result] = await db.query(sql, values);

      if (result.affectedRows > 0) isLiked = false;
    } else {
      // 좋아요가 없음
      // 좋아요 추가
      const sql = `INSERT INTO book_likes (user_id, book_id) VALUES(?, ?)`;
      const [result] = await db.query(sql, values);

      if (result.affectedRows > 0) isLiked = true;
    }

    // 최신 좋아요 개수 파악
    sql = `SELECT COUNT(*) AS totalLikes FROM book_likes WHERE book_id=?`;
    const [rows] = await db.query(sql, bookId);

    const { totalLikes } = rows[0];

    return res
      .status(StatusCodes.OK)
      .json({ bookId, isLiked, totalLikes: Number(totalLikes) });
  } catch (e) {
    console.log(e);
    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json(e);
  }
};
