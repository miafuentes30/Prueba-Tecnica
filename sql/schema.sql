-- SCHEMA.SQL 
-- Sistema de gestion de tareas

-- ENUM globales
CREATE TYPE rol_enum    AS ENUM ('usuario', 'administrador');
CREATE TYPE estado_enum AS ENUM ('pendiente', 'completada');

-- Tabla de usuarios
CREATE TABLE usuarios (
  id BIGSERIAL PRIMARY KEY,
  nombre TEXT NOT NULL UNIQUE,
  rol TEXT NOT NULL DEFAULT 'usuario'
    CHECK (rol IN ('usuario','administrador')),
  fecha_creacion TIMESTAMPTZ NOT NULL DEFAULT now()
);


-- Tabla de tareas
CREATE TABLE tareas (
  id BIGSERIAL PRIMARY KEY,
  titulo TEXT NOT NULL,
  descripcion TEXT,
  estado TEXT NOT NULL DEFAULT 'pendiente'
    CHECK (estado IN ('pendiente','completada')),
  fecha_creacion DATE NOT NULL DEFAULT CURRENT_DATE,
  fecha_vencimiento DATE NOT NULL,
  usuario_id BIGINT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  CONSTRAINT chk_vencimiento
    CHECK (fecha_vencimiento >= fecha_creacion)
);

-- Indices para optimizar las consultas que realice el usuario
CREATE INDEX idx_tareas_estado_fecha ON tareas (estado, fecha_vencimiento);
CREATE INDEX idx_tareas_usuario_estado_fecha ON tareas (usuario_id, estado, fecha_vencimiento);