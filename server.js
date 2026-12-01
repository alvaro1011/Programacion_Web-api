import "dotenv/config";
import express from "express";
import cors from "cors";
import { sequelize } from "./config/database.js";
import authRoutes from "./routes/auth.routes.js";
import vehiculosRoutes from "./routes/vehiculos.routes.js";

const app = express();
const PORT = Number(process.env.PORT) || 3000;

// Habilitar CORS para permitir peticiones desde el front-end en otro puerto
app.use(cors());
app.use(express.json({ limit: "4mb" }));

app.get("/", (_req, res) => {
  res.status(200).json({
    mensaje: "API AutoMarket funcionando",
    endpoints: {
      auth: [
        "POST /api/registro",
        "POST /api/login",
        "GET /api/perfil",
      ],
      vehiculos: [
        "GET /api/vehiculos",
        "GET /api/vehiculos/:id",
        "POST /api/vehiculos",
        "PUT /api/vehiculos/:id",
        "PATCH /api/vehiculos/:id",
        "DELETE /api/vehiculos/:id",
      ],
    },
  });
});

app.use("/api", authRoutes);
app.use("/api/vehiculos", vehiculosRoutes);

app.use((_req, res) => {
  res.status(404).json({ error: "Ruta no encontrada" });
});

app.use((error, _req, res, _next) => {
  if (error.type === "entity.too.large") {
    return res.status(413).json({ error: "La solicitud supera el tamaño máximo permitido" });
  }
  if (error instanceof SyntaxError && error.status === 400 && "body" in error) {
    return res.status(400).json({ error: "El cuerpo JSON enviado no es válido" });
  }
  console.error("Error inesperado en el servidor:", error);
  return res.status(500).json({ error: "Error interno del servidor" });
});

async function iniciarServidor() {
  try {
    await sequelize.authenticate();
    console.log("Conexión a MySQL establecida correctamente con Sequelize.");
    app.listen(PORT, () => {
      console.log(`Servidor AutoMarket API corriendo en http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("No se pudo conectar a MySQL:", error.message);
    process.exit(1);
  }
}

iniciarServidor();
