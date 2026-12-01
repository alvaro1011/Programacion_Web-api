import jwt from "jsonwebtoken";
import { Usuario } from "../models/Usuario.js";

/**
 * Verifica el token JWT y consulta el rol actual del usuario directamente en MySQL.
 * De esta manera, si el rol cambia en la base de datos, el cambio aplica de inmediato.
 */
export async function verificarToken(req, res, next) {
  const header = req.headers.authorization ?? "";
  const [tipo, token] = header.split(" ");

  if (tipo !== "Bearer" || !token) {
    return res.status(401).json({ error: "Falta el token de autorización" });
  }

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ error: "Token inválido o vencido" });
  }

  try {
    const usuarioDB = await Usuario.findByPk(payload.id, {
      attributes: ["id", "nombre", "email", "rol"],
    });

    if (!usuarioDB) {
      return res.status(401).json({ error: "El usuario asociado al token ya no existe" });
    }

    req.usuario = {
      id: usuarioDB.id,
      nombre: usuarioDB.nombre,
      email: usuarioDB.email,
      rol: usuarioDB.rol,
    };

    next();
  } catch (error) {
    console.error("Error al consultar usuario en BD:", error);
    return res.status(500).json({ error: "Error al verificar la sesión" });
  }
}

/**
 * Permite continuar únicamente si el rol consultado desde la BD es 'admin'.
 */
export function soloAdmin(req, res, next) {
  if (req.usuario?.rol !== "admin") {
    return res.status(403).json({
      error: "Acceso denegado: solo administradores pueden realizar esta acción",
    });
  }
  next();
}
