-- SCHEMA.SQL 
-- Sistema de gestion de tareas

-- ENUM globales
CREATE TYPE rol_enum    AS ENUM ('usuario', 'administrador');
CREATE TYPE estado_enum AS ENUM ('pendiente', 'completada');

-- Tabla de usuarios
CREATE TABLE usuarios (
    id INT PRIMARY KEY AUTO_INCREMENT,
    nombre VARCHAR(100) NOT NULL UNIQUE,
    rol rol_enum NOT NULL DEFAULT 'usuario',
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabla de tareas
CREATE TABLE tareas (
    id INT PRIMARY KEY AUTO_INCREMENT,
    titulo VARCHAR(255) NOT NULL,
    descripcion TEXT,
    estado estado_enum NOT NULL DEFAULT 'pendiente',
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    fecha_vencimiento DATE NOT NULL,
    usuario_id INT NOT NULL,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
    INDEX idx_estado (estado),
    INDEX idx_fecha_vencimiento (fecha_vencimiento),
    INDEX idx_usuario (usuario_id)
);

-- Indices para optimizar las consultas que realice el usuario
CREATE INDEX idx_estado_fecha ON tareas(estado, fecha_vencimiento);
CREATE INDEX idx_usuario_estado ON tareas(usuario_id, estado);