import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { Usuario } from "../models/Usuario.js";
import { verificarToken } from "../middlewares/auth.middleware.js";

const router = Router();
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validarRegistro({ nombre, email, password }) {
  const errores = {};

  if (typeof nombre !== "string" || nombre.trim().length < 3) {
    errores.nombre = "El nombre completo debe tener al menos 3 caracteres.";
  }

  if (typeof email !== "string" || !EMAIL_REGEX.test(email.trim())) {
    errores.email = "Ingresa un correo electrónico válido.";
  }

  if (typeof password !== "string" || password.length < 6) {
    errores.password = "La contraseña debe tener al menos 6 caracteres.";
  }

  return errores;
}

function validarLogin({ email, password }) {
  const errores = {};

  if (typeof email !== "string" || !EMAIL_REGEX.test(email.trim())) {
    errores.email = "Ingresa un correo electrónico válido.";
  }

  if (typeof password !== "string" || password.trim() === "") {
    errores.password = "La contraseña es obligatoria.";
  }

  return errores;
}

// POST /api/registro -> 201 creado, 400 errores por campo, 409 correo duplicado
router.post("/registro", async (req, res) => {
  try {
    const { nombre, email, password } = req.body ?? {};
    const errores = validarRegistro({ nombre, email, password });

    if (Object.keys(errores).length > 0) {
      return res.status(400).json({
        error: "Revisa los campos marcados en el formulario.",
        errores,
      });
    }

    const emailLimpio = email.trim().toLowerCase();
    const existente = await Usuario.findOne({ where: { email: emailLimpio } });

    if (existente) {
      return res.status(409).json({
        error: "El correo electrónico ya está registrado.",
        errores: { email: "Este correo electrónico ya está en uso." },
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const nuevoUsuario = await Usuario.create({
      nombre: nombre.trim(),
      email: emailLimpio,
      password: passwordHash,
      rol: "usuario",
    });

    return res.status(201).json({
      id: nuevoUsuario.id,
      nombre: nuevoUsuario.nombre,
      email: nuevoUsuario.email,
      rol: nuevoUsuario.rol,
    });
  } catch (error) {
    console.error("Error en POST /api/registro:", error);
    return res.status(500).json({ error: "Error en la base de datos" });
  }
});

// POST /api/login -> 200 token JWT, 400 errores por campo, 401 credenciales inválidas
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body ?? {};
    const errores = validarLogin({ email, password });

    if (Object.keys(errores).length > 0) {
      return res.status(400).json({
        error: "Completa los campos para iniciar sesión.",
        errores,
      });
    }

    const usuario = await Usuario.findOne({
      where: { email: email.trim().toLowerCase() },
    });

    const coincide = usuario
      ? await bcrypt.compare(password, usuario.password)
      : false;

    if (!coincide) {
      return res.status(401).json({
        error: "Correo o contraseña incorrectos.",
        errores: {
          password: "Correo o contraseña incorrectos.",
        },
      });
    }

    const token = jwt.sign(
      { id: usuario.id, email: usuario.email, rol: usuario.rol },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || "2h" }
    );

    return res.status(200).json({
      token,
      usuario: {
        id: usuario.id,
        nombre: usuario.nombre,
        email: usuario.email,
        rol: usuario.rol,
      },
    });
  } catch (error) {
    console.error("Error en POST /api/login:", error);
    return res.status(500).json({ error: "Error en la base de datos" });
  }
});

// GET /api/perfil -> devuelve el usuario y rol actuales consultados en BD
router.get("/perfil", verificarToken, (req, res) => {
  return res.status(200).json({ usuario: req.usuario });
});

export default router;
