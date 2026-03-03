export const HASH_POLICY = {
  HASH_ITERATIONS: 100000,
  HASH_ALGORITHM: "sha512",
  KEY_LENGTH: 64,
};

export const BOOK_POLICY = {
  NEW_BOOK_DAYS: 30,

  DEFAULT_BOOK_PAGE: 1,
  DEFAULT_PAGE_LIMIT: 8,
};

export const ORDER_STATUS = {
  PENDING: 0, // 결제 대기
  PAID: 1, // 결제 완료
  CANCELLED: 2, // 결제 취소
};

export const DELIVERY_STATUS = {
  READY: 0, // 배송 준비
  SHIPPING: 1, // 배송 중
  DELIVERED: 2, // 배송 완료
};
