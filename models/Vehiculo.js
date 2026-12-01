import { DataTypes } from "sequelize";
import { sequelize } from "../config/database.js";
import { Usuario } from "./Usuario.js";

export const Vehiculo = sequelize.define(
  "Vehiculo",
  {
    id: {
      type: DataTypes.BIGINT.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
    },
    title: {
      type: DataTypes.STRING(120),
      allowNull: false,
    },
    category: {
      type: DataTypes.ENUM("Camioneta", "Sedán", "Hatchback"),
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM("Nuevo", "Usado"),
      allowNull: false,
    },
    price: {
      type: DataTypes.DECIMAL(14, 2),
      allowNull: false,
      get() {
        const val = this.getDataValue("price");
        return val === null ? null : Number(val);
      },
    },
    contact: {
      type: DataTypes.CHAR(10),
      allowNull: false,
    },
    options: {
      type: DataTypes.JSON,
      allowNull: false,
      get() {
        const raw = this.getDataValue("options");
        if (Array.isArray(raw)) return raw;
        if (typeof raw === "string") {
          try {
            return JSON.parse(raw);
          } catch {
            return [];
          }
        }
        return [];
      },
    },
    img: {
      type: DataTypes.TEXT("medium"),
      allowNull: true,
    },
    usuarioId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: "usuario_id",
    },
  },
  {
    tableName: "vehiculos",
    timestamps: true,
    createdAt: "creado_en",
    updatedAt: "actualizado_en",
  }
);

Usuario.hasMany(Vehiculo, { foreignKey: "usuarioId", as: "vehiculos" });
Vehiculo.belongsTo(Usuario, { foreignKey: "usuarioId", as: "usuario" });
