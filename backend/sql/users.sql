-- Listar todos los usuarios (para login y combos)
SELECT id, nombre_usuario, rol, fecha_creacion
FROM usuarios
ORDER BY nombre_usuario;

-- Crear usuario (nombre único + rol)
-- :nombre, :rol
INSERT INTO usuarios (nombre_usuario, rol)
VALUES (:nombre, :rol)
RETURNING id INTO :id_out;
