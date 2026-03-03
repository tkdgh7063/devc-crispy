import { configDotenv } from "dotenv";
import { createConnection } from "mysql2/promise";

configDotenv();

const conn_opt = {
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_DATABASE,
  timezone: "+09:00",
  dateStrings: true,
};

const conn = await createConnection(conn_opt);

export default conn;
