-- 1) Listar tareas - admin ve todas, usuario ve solo las suyas
SELECT 
  t.id, t.titulo, t.descripcion, t.estado,
  t.fecha_creacion, t.fecha_vencimiento,
  u.nombre_usuario AS usuario_asignado, u.id AS usuario_id
FROM tareas t
JOIN usuarios u ON u.id = t.usuario_id
WHERE (:es_admin = 'Y') OR (t.usuario_id = :usuario_id)
ORDER BY t.fecha_vencimiento ASC;

-- 2) Crear tarea
INSERT INTO tareas
  (titulo, descripcion, estado, fecha_creacion, fecha_vencimiento, usuario_id)
VALUES
  (:titulo, :descripcion, :estado, :fecha_creacion, :fecha_vencimiento, :usuario_id)
RETURNING id INTO :id_out;

-- 3) Actualizar tarea por id
UPDATE tareas
SET
  titulo = :titulo,
  descripcion = :descripcion,
  estado = :estado,
  fecha_vencimiento = :fecha_vencimiento
WHERE id = :id;

-- 4) Eliminar tarea por id
DELETE FROM tareas
WHERE id = :id;

-- 5) Stats por estado
SELECT estado, COUNT(*) AS cantidad
FROM tareas
WHERE (:es_admin = 'Y') OR (usuario_id = :usuario_id)
GROUP BY estado;

-- 6) Stats vencidas
SELECT COUNT(*) AS vencidas
FROM tareas
WHERE estado = 'pendiente'
  AND fecha_vencimiento < TRUNC(SYSDATE)
  AND ( (:es_admin = 'Y') OR (usuario_id = :usuario_id) );

-- 7) ELIMINAR TAREA (admin: cualquiera / usuario: solo propias)
DELETE FROM tareas
WHERE id = :id
  AND ( :es_admin = 'Y'
     OR ( :es_admin = 'N' AND usuario_id = :usuario_id ) );
