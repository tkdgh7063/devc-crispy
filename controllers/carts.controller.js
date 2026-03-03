import { StatusCodes } from "http-status-codes";
import db from "../db.js";

export const getCart = async (req, res) => {
  // const userId = req.headers.authorization;
  const userId = 4;

  try {
    // 카트 체크
    const sql = `
    SELECT
        cart_items.id AS cartItemId,
        books.id AS bookId,
        books.title,
        books.summary,
        books.price,
        cart_items.quantity
    FROM
        carts
    JOIN cart_items ON carts.id = cart_items.cart_id
    JOIN books ON cart_items.book_id = books.id
    WHERE
        carts.user_id = ?`;
    const [carts] = await db.query(sql, userId);

    return res.status(StatusCodes.OK).json(carts);
  } catch (e) {
    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json(e);
  }
};

export const addItemToCart = async (req, res) => {
  const userId = 4;
  let { bookId, quantity = 1 } = req.body;
  if (!bookId) {
    return res.status(StatusCodes.BAD_REQUEST).json(`도서 ID 필수`);
  }

  if (!quantity || quantity < 1) {
    quantity = 1;
  }

  try {
    let sql = `SELECT id FROM carts WHERE user_id=?`;
    const [carts] = await db.query(sql, userId);

    let cartId;
    if (carts.length === 0) {
      // 카트가 존재하지 않음
      const sql = `INSERT INTO carts (user_id) VALUES (?)`;
      const [result] = await db.query(sql, userId);

      cartId = result.insertId;
    } else {
      cartId = carts[0].id;
    }

    sql = `INSERT INTO cart_items (cart_id, book_id, quantity) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE quantity = quantity + VALUES(quantity)`;
    const values = [cartId, bookId, quantity];
    const [insertResult] = await db.query(sql, values);

    switch (insertResult.affectedRows) {
      case 0:
        // 바뀐 행이 없음
        break;
      case 1:
        // 장바구니 도서가 처음 담김
        break;
      case 2:
        // 장바구니 도서 수량이 업데이트됨
        break;
      default:
    }

    const result = {
      bookId,
      quantity,
    };

    return res.status(StatusCodes.CREATED).json(result);
  } catch (e) {
    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json(e);
  }
};

export const deleteItem = async (req, res) => {
  const { cartItemId } = req.params;
  if (!cartItemId) {
    return res
      .status(StatusCodes.BAD_REQUEST)
      .json({ message: "품목 선택 핖수" });
  }

  try {
    const sql = `DELETE FROM cart_items WHERE id=?`;
    const [result] = await db.query(sql, cartItemId);

    if (result.affectedRows === 0) {
      // 삭제된 행이 존재하지 않음
      return res
        .status(StatusCodes.NOT_FOUND)
        .json("삭제할 품목이 존재하지 않음");
    }

    return res.status(StatusCodes.OK).json();
  } catch (e) {
    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json(e);
  }
};
