import { Router } from "express";
import { Op } from "sequelize";
import { Vehiculo } from "../models/Vehiculo.js";
import { verificarToken, soloAdmin } from "../middlewares/auth.middleware.js";

const router = Router();

const CATEGORIAS = ["Camioneta", "Sedán", "Hatchback"];
const ESTADOS = ["Nuevo", "Usado"];
const CAMPOS_VEHICULO = ["title", "category", "status", "price", "contact", "options", "img"];
const MAX_IMG_LENGTH = 3_500_000;

function parseId(rawId) {
  if (!/^\d+$/.test(String(rawId))) return null;
  const id = Number(rawId);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function parsePrice(rawPrice) {
  if (
    rawPrice === undefined ||
    rawPrice === null ||
    rawPrice === "" ||
    typeof rawPrice === "boolean"
  ) {
    return NaN;
  }
  return Number(rawPrice);
}

function isValidImg(img) {
  if (typeof img !== "string") return false;
  const trimmed = img.trim();
  if (trimmed === "") return true;
  if (trimmed.length > MAX_IMG_LENGTH) return false;
  return (
    trimmed.startsWith("data:image/") ||
    trimmed.startsWith("assets/") ||
    /^https?:\/\/.+/.test(trimmed)
  );
}

/**
 * Valida los campos de un vehículo y devuelve errores por campo ({ errores, datos }).
 * Si parcial=true (PATCH), solo valida los campos presentes en payload.
 */
function validarVehiculo(payload, { parcial = false } = {}) {
  const errores = {};
  const datos = {};

  const debeValidar = (campo) => !parcial || Object.hasOwn(payload, campo);

  if (debeValidar("title")) {
    const title = typeof payload.title === "string" ? payload.title.trim() : "";
    if (title.length < 3 || title.length > 120) {
      errores.title = "El título del vehículo debe tener entre 3 y 120 caracteres.";
    } else {
      datos.title = title;
    }
  }

  if (debeValidar("category")) {
    if (!CATEGORIAS.includes(payload.category)) {
      errores.category = "Selecciona una categoría válida (Camioneta, Sedán o Hatchback).";
    } else {
      datos.category = payload.category;
    }
  }

  if (debeValidar("status")) {
    if (!ESTADOS.includes(payload.status)) {
      errores.status = "Selecciona un estado válido (Nuevo o Usado).";
    } else {
      datos.status = payload.status;
    }
  }

  if (debeValidar("price")) {
    const price = parsePrice(payload.price);
    if (!Number.isFinite(price) || price <= 0) {
      errores.price = "Ingresa un precio numérico mayor que 0.";
    } else {
      datos.price = Math.round(price * 100) / 100;
    }
  }

  if (debeValidar("contact")) {
    const contact =
      typeof payload.contact === "string"
        ? payload.contact.trim()
        : String(payload.contact ?? "").trim();
    if (!/^\d{10}$/.test(contact)) {
      errores.contact = "El celular debe tener exactamente 10 dígitos numéricos.";
    } else {
      datos.contact = contact;
    }
  }

  if (debeValidar("options")) {
    if (!Array.isArray(payload.options) || payload.options.length === 0) {
      errores.options = "Marca al menos una opción entre 1 y 5.";
    } else {
      const parsed = payload.options.map(Number);
      const invalid = parsed.some((opt) => !Number.isInteger(opt) || opt < 1 || opt > 5);
      if (invalid) {
        errores.options = "Las opciones deben ser números enteros entre 1 y 5.";
      } else {
        datos.options = [...new Set(parsed)].sort((a, b) => a - b);
      }
    }
  }

  if (Object.hasOwn(payload, "img")) {
    if (payload.img === null || payload.img === "") {
      datos.img = null;
    } else if (!isValidImg(payload.img)) {
      errores.img = "La imagen debe ser un archivo válido, ruta local o URL válida.";
    } else {
      datos.img = payload.img.trim();
    }
  }

  return { errores, datos };
}

// 1. GET /api/vehiculos -> 200 (soporta filtros ?q=&category=&status=&max=)
router.get("/", async (req, res) => {
  try {
    const { q, category, status, max } = req.query;
    const where = {};

    if (q && String(q).trim() !== "") {
      const term = `%${String(q).trim()}%`;
      where[Op.or] = [
        { title: { [Op.like]: term } },
        { category: { [Op.like]: term } },
        { status: { [Op.like]: term } },
      ];
    }

    if (category && String(category).trim() !== "") {
      if (!CATEGORIAS.includes(category)) {
        return res.status(400).json({ error: "Categoría de filtro no válida" });
      }
      where.category = category;
    }

    if (status && String(status).trim() !== "") {
      if (!ESTADOS.includes(status)) {
        return res.status(400).json({ error: "Estado de filtro no válido" });
      }
      where.status = status;
    }

    if (max !== undefined && max !== "") {
      const precioMax = Number(max);
      if (!Number.isFinite(precioMax) || precioMax < 0) {
        return res.status(400).json({
          error: "El parámetro max debe ser un número mayor o igual a 0",
        });
      }
      where.price = { [Op.lte]: precioMax };
    }

    const vehiculos = await Vehiculo.findAll({
      where,
      order: [["id", "DESC"]],
    });

    return res.status(200).json(vehiculos);
  } catch (error) {
    console.error("Error en GET /api/vehiculos:", error);
    return res.status(500).json({ error: "Error en la base de datos" });
  }
});

// 2. GET /api/vehiculos/:id -> 200, 400 (id inválido), 404 (no encontrado)
router.get("/:id", async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    return res.status(400).json({ error: "El ID del vehículo no es válido" });
  }

  try {
    const vehiculo = await Vehiculo.findByPk(id);
    if (!vehiculo) {
      return res.status(404).json({ error: "Vehículo no encontrado" });
    }
    return res.status(200).json(vehiculo);
  } catch (error) {
    console.error("Error en GET /api/vehiculos/:id:", error);
    return res.status(500).json({ error: "Error en la base de datos" });
  }
});

// 3. POST /api/vehiculos (requiere token + rol admin) -> 201, 400 (errores por campo), 401, 403
router.post("/", verificarToken, soloAdmin, async (req, res) => {
  const payload = req.body ?? {};
  const { errores, datos } = validarVehiculo(payload, { parcial: false });

  if (Object.keys(errores).length > 0) {
    return res.status(400).json({
      error: "Revisa los campos del vehículo.",
      errores,
    });
  }

  try {
    const nuevo = await Vehiculo.create({
      ...datos,
      img: datos.img ?? null,
      usuarioId: req.usuario.id,
    });
    return res.status(201).json(nuevo);
  } catch (error) {
    console.error("Error en POST /api/vehiculos:", error);
    return res.status(500).json({ error: "Error en la base de datos" });
  }
});

// 4. PUT /api/vehiculos/:id (requiere token + rol admin) -> 200, 400, 401, 403, 404
router.put("/:id", verificarToken, soloAdmin, async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    return res.status(400).json({ error: "El ID del vehículo no es válido" });
  }

  const payload = req.body ?? {};
  const { errores, datos } = validarVehiculo(payload, { parcial: false });

  if (Object.keys(errores).length > 0) {
    return res.status(400).json({
      error: "PUT requiere todos los campos válidos.",
      errores,
    });
  }

  try {
    const vehiculo = await Vehiculo.findByPk(id);
    if (!vehiculo) {
      return res.status(404).json({ error: "Vehículo no encontrado" });
    }

    await vehiculo.update({
      ...datos,
      img: Object.hasOwn(datos, "img") ? datos.img : vehiculo.img,
    });

    return res.status(200).json(vehiculo);
  } catch (error) {
    console.error("Error en PUT /api/vehiculos/:id:", error);
    return res.status(500).json({ error: "Error en la base de datos" });
  }
});

// 5. PATCH /api/vehiculos/:id (requiere token + rol admin) -> 200, 400, 401, 403, 404
router.patch("/:id", verificarToken, soloAdmin, async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    return res.status(400).json({ error: "El ID del vehículo no es válido" });
  }

  const payload = req.body ?? {};
  const recibidos = Object.keys(payload);

  if (
    recibidos.length === 0 ||
    recibidos.some((campo) => !CAMPOS_VEHICULO.includes(campo))
  ) {
    return res.status(400).json({
      error: "Envía al menos un campo válido: title, category, status, price, contact, options o img.",
    });
  }

  const { errores, datos } = validarVehiculo(payload, { parcial: true });
  if (Object.keys(errores).length > 0) {
    return res.status(400).json({
      error: "Hay errores en los campos enviados para actualizar.",
      errores,
    });
  }

  try {
    const vehiculo = await Vehiculo.findByPk(id);
    if (!vehiculo) {
      return res.status(404).json({ error: "Vehículo no encontrado" });
    }

    await vehiculo.update(datos);
    return res.status(200).json(vehiculo);
  } catch (error) {
    console.error("Error en PATCH /api/vehiculos/:id:", error);
    return res.status(500).json({ error: "Error en la base de datos" });
  }
});

// 6. DELETE /api/vehiculos/:id (requiere token + rol admin consultado en BD) -> 204, 400, 401, 403, 404
router.delete("/:id", verificarToken, soloAdmin, async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    return res.status(400).json({ error: "El ID del vehículo no es válido" });
  }

  try {
    const vehiculo = await Vehiculo.findByPk(id);
    if (!vehiculo) {
      return res.status(404).json({ error: "Vehículo no encontrado" });
    }

    await vehiculo.destroy();
    return res.status(204).end();
  } catch (error) {
    console.error("Error en DELETE /api/vehiculos/:id:", error);
    return res.status(500).json({ error: "Error en la base de datos" });
  }
});

export default router;
