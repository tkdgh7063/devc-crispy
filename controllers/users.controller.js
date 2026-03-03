import crypto from "crypto";
import { configDotenv } from "dotenv";
import { StatusCodes } from "http-status-codes";
import jwt from "jsonwebtoken";
import db from "../db.js";
import { HASH_POLICY } from "../utils/constants.js";

configDotenv();

// 반복되는 비밀번호 암호화도 함수로 분리
const hashPassword = (password) => {};
const verifyPassword = (password, hashedPassword) => {};

export const join = async (req, res) => {
  const { email, username, password } = req.body;

  try {
    // email 중복 체크
    const [existingUser] = await db.query(
      `SELECT id FROM users WHERE email = ?`,
      email,
    );

    if (existingUser.length > 0) {
      return res
        .status(StatusCodes.BAD_REQUEST)
        .json({ message: "이미 사용 중인 이메일입니다." });
    }

    // 비밀번호 암호화
    const salt = crypto.randomBytes(KEY_LENGTH).toString("base64");
    const hashedPassword = crypto
      .pbkdf2Sync(
        password,
        salt,
        HASH_POLICY.HASH_ITERATIONS,
        HASH_POLICY.KEY_LENGTH,
        HASH_POLICY.HASH_ALGORITHM,
      )
      .toString("base64");

    // DB에 회원가입
    const sql = `INSERT INTO users (email, name, password, salt) VALUES (?, ?, ?, ?)`;
    const values = [email, username, hashedPassword, salt];

    const [results] = await db.query(sql, values);

    return res.status(StatusCodes.CREATED).json({ results });
  } catch (e) {
    if (e.code) {
      // 쿼리 에러
      console.error(e);
      return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ e });
    }

    console.error(e);
    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ e });
  }
};

export const login = async (req, res) => {
  const { email, password } = req.body;

  try {
    // 로그인 처리
    const sql = `SELECT * FROM users WHERE email=?`;
    const [rows] = await db.query(sql, email);

    const loginUser = rows[0];
    if (!loginUser) {
      // 이메일이 존재하지 않거나 패스워드 불일치
      return res.status(StatusCodes.UNAUTHORIZED).end();
    }

    // 비밀번호 확인
    const tempHash = crypto
      .pbkdf2Sync(
        password,
        loginUser.salt,
        HASH_ITERATIONS,
        KEY_LENGTH,
        HASH_ALGORITHM,
      )
      .toString("base64");
    if (loginUser.password != tempHash) {
      return res.status(StatusCodes.UNAUTHORIZED).end();
    }

    // 토큰 발행
    const token = jwt.sign(
      { email: loginUser.email },
      process.env.JWT_SECRET_KEY,
      { expiresIn: "5m", issuer: "shin" },
    );

    // 쿠키에 토큰 담기
    res.cookie("token", token, {
      httpOnly: true,
    });
    console.log(token);

    return res.status(StatusCodes.OK).json({ message: "LOGIN SUCCESS" });
  } catch (e) {
    console.error(e);
    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ e });
  }
};

export const passwordResetRequest = async (req, res) => {
  const { email } = req.body;

  try {
    // 비밀번호 초기화 이메일
    const sql = `SELECT * FROM users WHERE email=?`;
    const [rows] = await db.query(sql, email);

    const user = rows[0];
    if (!user) {
      return res.status(StatusCodes.NOT_FOUND).end();
    }

    return res.status(StatusCodes.OK).json({ email });
  } catch (e) {
    console.error(e);
    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ e });
  }
};

export const passwordReset = async (req, res) => {
  const { email, password, confirm_password } = req.body;
  if (password != confirm_password) {
    // 비밀번호 확인 불일치
    return res.status(StatusCodes.BAD_REQUEST).end();
  }

  try {
    // 비밀번호 암호화
    const salt = crypto.randomBytes(KEY_LENGTH).toString("base64");
    const hashedPassword = crypto
      .pbkdf2Sync(password, salt, HASH_ITERATIONS, KEY_LENGTH, HASH_ALGORITHM)
      .toString("base64");

    // 비밀번호 초기화
    const sql = `UPDATE users SET password=?, salt=? WHERE email=?`;
    const values = [hashedPassword, salt, email];
    const [result] = await db.query(sql, values);

    if (result.affectedRows == 0) {
      return res.status(StatusCodes.NOT_FOUND).end();
    }

    return res.status(StatusCodes.OK).json(result);
  } catch (e) {
    console.error(e);
    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ e });
  }
};
