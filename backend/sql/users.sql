-- Listar todos los usuarios
SELECT 
  id, 
  TRIM(nombre_usuario) AS nombre_usuario, 
  rol, 
  fecha_creacion
FROM usuarios
ORDER BY nombre_usuario;

-- Crear usuario 
INSERT INTO usuarios (nombre_usuario, rol)
VALUES (:nombre, :rol)
RETURNING id INTO :id_out;


