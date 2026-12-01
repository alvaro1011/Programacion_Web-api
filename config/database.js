import "dotenv/config";
import mysql2 from "mysql2";
import { Sequelize } from "sequelize";

if (!process.env.JWT_SECRET) {
  throw new Error("Configura JWT_SECRET en el archivo .env antes de iniciar la API.");
}

export const sequelize = new Sequelize(
  process.env.DB_NAME || "automarket_web",
  process.env.DB_USER || "root",
  process.env.DB_PASSWORD || "",
  {
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT) || 3306,
    dialect: "mysql",
    dialectModule: mysql2,
    logging: false,
    pool: {
      max: 10,
      min: 0,
      acquire: 30000,
      idle: 10000,
    },
  }
);
