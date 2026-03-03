import { StatusCodes } from "http-status-codes";
import db from "../db.js";
import { DELIVERY_STATUS, ORDER_STATUS } from "../utils/constants.js";

export const getDeliveryList = async (req, res) => {
  const userId = 4;

  try {
    const sql = `
    SELECT
        d.id AS deliveryId,
        d.summary_title AS summaryTitle,
        d.total_price AS totalPrice,
        d.total_quantity AS totalQuantity,
        dp.address,
        dp.address_detail AS addressDetail,
        dp.recipient_name AS recipientName,
        dp.recipient_phone AS recipientPhone
    FROM
        deliveries d
    JOIN delivery_place dp ON d.delivery_place_id = dp.id
    WHERE
        d.user_id = ?`;
    const [rows] = await db.query(sql, userId);

    const results = rows.map((row) => ({
      deliveryId: row.deliveryId,
      delivery: {
        address: row.address,
        addressDetail: row.addressDetail,
        recipientName: row.recipientName,
        recipientPhone: row.recipientPhone,
      },
      summaryTitle: row.summaryTitle,
      totalPrice: row.totalPrice,
      totalQuantity: row.totalQuantity,
    }));

    return res.status(StatusCodes.OK).json(results);
  } catch (e) {
    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json(e);
  }
};

export const createDelivery = async (req, res) => {
  const { orderId, delivery } = req.body;
  const { address, addressDetail, recipientName, recipientPhone } = delivery;
  const userId = 4;

  try {
    await db.beginTransaction();

    // 주문서를 가져옴
    let sql = `
    SELECT
        o.total_price AS totalPrice,
        o.total_quantity AS totalQuantity,
        o.order_status AS status,
        o.expired_at AS expiredAt,
        (
            SELECT
                title
            FROM
                books b
                JOIN order_items oi ON b.id = oi.book_id
            WHERE
                oi.order_id = ?
            LIMIT
                1
        ) as mainTitle,
        (
            SELECT
                COUNT(*)
            FROM
                order_items
            WHERE
                order_id = ?
        ) as itemCount
    FROM
        orders o
    WHERE
        o.id = ?
        AND o.user_id = ?`;
    let values = [orderId, orderId, orderId, userId];
    const [order] = await db.query(sql, values);
    if (order.length === 0) {
      // 해당 주문서가 존재하지 않음
      return res.status(StatusCodes.NOT_FOUND).json("주문서가 존재하지 않음");
    }

    if (new Date(order[0].expired_at) < Date.now()) {
      // 주문서가 만료됨
      return res.status(StatusCodes.BAD_REQUEST).json("주문서가 만료됨");
    }

    if (order[0].status !== ORDER_STATUS.PENDING) {
      // 주문 상태가 결제 완료 혹은 결제 취소
      return res.status(StatusCodes.BAD_REQUEST).json("이미 완료된 주문서");
    }

    const { totalPrice, totalQuantity, mainTitle, itemCount } = order[0];
    const summaryTitle =
      itemCount > 1 ? `${mainTitle} 외 ${itemCount - 1}건` : mainTitle;

    // 배송지 생성
    sql = `
    INSERT INTO
        delivery_place (
            user_id,
            address,
            address_detail,
            recipient_name,
            recipient_phone
        )
    VALUES
        (?, ?, ?, ?, ?)`;
    values = [userId, address, addressDetail, recipientName, recipientPhone];
    const [deliveryPlaceResult] = await db.query(sql, values);

    const deliveryPlaceId = deliveryPlaceResult.insertId;

    // 배송 생성
    sql = `
    INSERT INTO
        deliveries (
            user_id,
            order_id,
            summary_title,
            total_price,
            total_quantity,
            delivery_status,
            delivery_place_id
        )
    VALUES
        (?, ?, ?, ?, ?, ?, ?)`;
    values = [
      userId,
      orderId,
      summaryTitle,
      totalPrice,
      totalQuantity,
      DELIVERY_STATUS.READY,
      deliveryPlaceId,
    ];
    const [deliveryResult] = await db.query(sql, values);

    const deliveryId = deliveryResult.insertId;

    // 주문서 상태 업데이트
    sql = `UPDATE orders SET order_status = ? WHERE id = ?`;
    values = [ORDER_STATUS.PAID, orderId];
    const [orderUpdateResult] = await db.query(sql, values);

    const estimatedArrival = new Date();
    estimatedArrival.setDate(new Date().getDate() + 3);

    // 모든 작업 커밋
    await db.commit();

    return res.status(StatusCodes.CREATED).json({
      orderId,
      deliveryId,
      summaryTitle,
      totalPrice,
      totalQuantity,
      status: "배송 준비중",
      receiver: recipientName,
      estimatedArrival: estimatedArrival.toISOString().split("T")[0],
    });
  } catch (e) {
    await db.rollback();
    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json(e);
  }
};

export const getDeliveryDetails = async (req, res) => {
  const deliveryId = Number(req.params.deliveryId);
  if (isNaN(deliveryId)) {
    return res.status(StatusCodes.BAD_REQUEST).json("delivery ID 오류");
  }

  const userId = 4;

  try {
    const sql = `
    SELECT
        d.id AS deliveryId,
        d.order_id AS orderId,
        d.summary_title AS summaryTitle,
        d.total_price AS totalPrice,
        d.total_quantity AS totalQuantity,
        d.delivery_status AS status,
        d.created_at AS createdAt,
        dp.address,
        dp.address_detail AS addressDetail,
        dp.recipient_name AS recipientName,
        dp.recipient_phone AS recipientPhone,
        oi.book_id AS bookId,
        b.title,
        oi.price,
        oi.quantity
    FROM
        deliveries d
    JOIN order_items oi ON oi.order_id = d.order_id
    JOIN books b ON b.id = oi.book_id
    JOIN delivery_place dp ON dp.id = d.delivery_place_id
    WHERE
        d.id = ?
        AND d.user_id = ?`;
    const values = [deliveryId, userId];
    const [rows] = await db.query(sql, values);

    if (rows.length === 0) {
      return res.status(StatusCodes.NOT_FOUND).json("배송 정보를 찾을 수 없음");
    }

    const estimatedArrival = new Date(rows[0].createdAt);
    estimatedArrival.setDate(estimatedArrival.getDate() + 3);

    const result = {
      deliveryId: rows[0].deliveryId,
      orderId: rows[0].orderId,
      summaryTitle: rows[0].summaryTitle,
      totalPrice: rows[0].totalPrice,
      totalQuantity: rows[0].totalQuantity,
      status: rows[0].status,
      createdAt: rows[0].createdAt,
      estimatedArrival: estimatedArrival
        .toISOString()
        .split("T")
        .slice(0, 10)[0],

      delivery: {
        address: rows[0].address,
        addressDetail: rows[0].addressDetail,
        recipientName: rows[0].recipientName,
        recipientPhone: rows[0].recipientPhone,
      },

      orderItems: rows.map((row) => ({
        bookId: row.bookId,
        title: row.title,
        price: row.price,
        quantity: row.quantity,
      })),
    };

    return res.status(StatusCodes.OK).json(result);
  } catch (e) {
    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json(e);
  }
};
