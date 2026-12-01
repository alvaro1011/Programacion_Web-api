CREATE DATABASE IF NOT EXISTS automarket_web
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE automarket_web;

DROP TABLE IF EXISTS vehiculos;
DROP TABLE IF EXISTS usuarios;

CREATE TABLE usuarios (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  rol ENUM('usuario', 'admin') NOT NULL DEFAULT 'usuario',
  creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE vehiculos (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(120) NOT NULL,
  category ENUM('Camioneta', 'Sedán', 'Hatchback') NOT NULL,
  status ENUM('Nuevo', 'Usado') NOT NULL,
  price DECIMAL(14, 2) NOT NULL,
  contact CHAR(10) NOT NULL,
  options JSON NOT NULL,
  img MEDIUMTEXT NULL,
  usuario_id INT NULL,
  creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_vehiculos_usuario
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
    ON DELETE SET NULL
);

-- Cuentas de prueba (contraseñas cifradas con bcryptjs: admin123 y usuario123)
INSERT INTO usuarios (nombre, email, password, rol) VALUES
  ('Administrador AutoMarket', 'admin@automarket.com', '$2b$10$h47wQQ2J1g0utBFZnMpyK.jxCxsQsFo9eqIJwdsG/D47DP6/AdQee', 'admin'),
  ('Alvaro Guerrero', 'usuario@automarket.com', '$2b$10$UkR2sRpJFvhd/G3N90cBlOLzhkv5smmvNnZ8NP6zpmMTs./KXUiQa', 'usuario');

-- Vehículos iniciales del catálogo
INSERT INTO vehiculos (title, category, status, price, contact, options, img, usuario_id) VALUES
  ('Chevrolet Tracker 2026', 'Camioneta', 'Nuevo', 92000000.00, '3009876543', '[1, 2, 3]', 'assets/Tracker2026Gris.webp', 1),
  ('Aveo Emotion 2012', 'Sedán', 'Usado', 27000000.00, '3101234567', '[1, 4]', 'assets/AveoEmotion2012Negro.jpg', 1),
  ('Kia Cerato Forte 2013', 'Sedán', 'Usado', 36500000.00, '3157654321', '[2, 3, 5]', 'assets/Ceratoforte2013Gris.jpg', 2);

-- Ejemplo para cambiar el rol de un usuario desde la base de datos (Reto 1):
-- UPDATE usuarios SET rol = 'admin' WHERE email = 'usuario@automarket.com';
