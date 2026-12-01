# AutoMarket API (Back-end)

API REST de **AutoMarket** construida con **Node.js**, **Express**, **Sequelize (ORM)**, **MySQL (`mysql2`)**, **bcryptjs**, **JWT** y **CORS**. El front-end se encuentra en el repositorio separado `Programacion_Web`.

## Estructura del proyecto

```text
Programacion_Web-api/
├── config/
│   └── database.js                       # Conexión Sequelize + mysql2 usando .env
├── middlewares/
│   └── auth.middleware.js                # verificarToken (consulta el rol en BD) y soloAdmin
├── models/
│   ├── Usuario.js                        # Modelo Sequelize de usuarios
│   └── Vehiculo.js                       # Modelo Sequelize de vehículos
├── routes/
│   ├── auth.routes.js                    # POST /api/registro, POST /api/login, GET /api/perfil
│   └── vehiculos.routes.js               # 6 endpoints CRUD de /api/vehiculos
├── postman/
│   └── AutoMarket.postman_collection.json
├── database.sql                          # Script MySQL para crear BD, tablas y datos iniciales
├── .env.example                          # Plantilla de variables de entorno
├── .gitignore
├── package.json
└── server.js
```

## Requisitos previos

- **Node.js** 18 o superior
- **MySQL Server** 8.0+ (puedes ejecutar el script desde MySQL Workbench, HeidiSQL o consola)

## Cómo ejecutarlo

1. **Crear la base de datos y las tablas en MySQL:**
   Ejecuta el archivo `database.sql` en tu gestor de MySQL:
   ```sql
   SOURCE database.sql;
   ```
   Esto crea la base de datos `automarket_web`, las tablas `usuarios` y `vehiculos`, 3 vehículos iniciales y 2 cuentas de prueba:
   - **Admin:** `admin@automarket.com` / `admin123` (puede crear, editar, ajustar y eliminar vehículos)
   - **Usuario:** `usuario@automarket.com` / `usuario123` (puede iniciar sesión y consultar el catálogo; recibe `403` si intenta crear, editar, ajustar o eliminar)

2. **Configurar las variables de entorno:**
   Copia `.env.example` a `.env` y coloca tus credenciales locales (el archivo `.env` está en `.gitignore` y no se sube al repositorio):
   ```env
   PORT=3000
   DB_HOST=localhost
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=tu_clave_mysql
   DB_NAME=automarket_web
   JWT_SECRET=una-clave-secreta-larga
   JWT_EXPIRES_IN=2h
   ```

3. **Instalar dependencias y arrancar la API:**
   ```bash
   npm install
   npm start
   ```
   *(Para desarrollo con recarga automática: `npm run dev`.)*

   La API quedará escuchando en `http://localhost:3000`.

## Endpoints principales

### Autenticación
- `POST /api/registro` (`201`, `400`, `409`): registra un usuario con contraseña cifrada con `bcryptjs` y `rol = 'usuario'`.
- `POST /api/login` (`200`, `400`, `401`): valida credenciales y entrega un token JWT.
- `GET /api/perfil` (`200`, `401`): requiere `Authorization: Bearer <token>` y devuelve los datos del usuario con su rol consultado en la base de datos.

### Vehículos (6 endpoints CRUD)
- `GET /api/vehiculos` (`200`, `400`): lista pública de vehículos (admite `?q=`, `?category=`, `?status=`, `?max=`).
- `GET /api/vehiculos/:id` (`200`, `400`, `404`): obtiene el detalle público de un vehículo.
- `POST /api/vehiculos` *(requiere token + rol `admin`)* (`201`, `400`, `401`, `403`): crea un vehículo nuevo.
- `PUT /api/vehiculos/:id` *(requiere token + rol `admin`)* (`200`, `400`, `401`, `403`, `404`): reemplaza todos los datos del vehículo.
- `PATCH /api/vehiculos/:id` *(requiere token + rol `admin`)* (`200`, `400`, `401`, `403`, `404`): actualiza parcialmente los campos enviados (por ejemplo, `price` y `status`).
- `DELETE /api/vehiculos/:id` *(requiere token + rol `admin`)* (`204`, `400`, `401`, `403`, `404`): elimina un vehículo.

## Validaciones, seguridad y retos implementados

- **Errores por campo:** cuando llegan datos inválidos (`400`) o correo duplicado (`409`), la API devuelve un objeto `errores` con un mensaje específico por cada campo (`title`, `category`, `status`, `price`, `contact`, `options`, `img`, `nombre`, `email`, `password`).
- **CORS habilitado:** configurado con el paquete `cors` para permitir peticiones desde el front-end en otro puerto.
- **Reto 1 — Rol desde la base de datos:** el middleware `verificarToken` en `middlewares/auth.middleware.js` consulta el rol actual del usuario en MySQL en cada petición protegida (`Usuario.findByPk`), evitando depender de un rol desactualizado en el token JWT.
- **Reto 2 — ORM con Sequelize:** todas las consultas a MySQL se realizan mediante los modelos Sequelize (`Usuario` y `Vehiculo`) usando `mysql2` como conector.
- **Colección de Postman:** incluida en `postman/AutoMarket.postman_collection.json` para probar todos los endpoints y códigos HTTP.
