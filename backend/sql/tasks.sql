-- Listar tareas (admin ve todo, usuario solo las suyas)
-- :es_admin ('Y'/'N'), :usuario_id
SELECT 
  t.id, t.titulo, t.descripcion, t.estado,
  t.fecha_creacion, t.fecha_vencimiento,
  u.nombre_usuario AS usuario_asignado, u.id AS usuario_id
FROM tareas t
JOIN usuarios u ON u.id = t.usuario_id
WHERE (:es_admin = 'Y') OR (t.usuario_id = :usuario_id)
ORDER BY t.fecha_vencimiento ASC;

-- Crear tarea
-- :titulo, :descripcion, :estado, :fecha_creacion (DATE), :fecha_vencimiento (DATE), :usuario_id
INSERT INTO tareas
  (titulo, descripcion, estado, fecha_creacion, fecha_vencimiento, usuario_id)
VALUES
  (:titulo, :descripcion, :estado, :fecha_creacion, :fecha_vencimiento, :usuario_id)
RETURNING id INTO :id_out;

-- Cambiar estado de una tarea
-- :id, :estado
UPDATE tareas
SET estado = :estado
WHERE id = :id;

-- Stats (pendientes, completadas, vencidas)
-- A) Conteo por estado (global o por usuario según filtros en app)
SELECT estado, COUNT(*) AS cantidad
FROM tareas
GROUP BY estado;

-- B) Vencidas (hoy = TRUNC(SYSDATE))
SELECT COUNT(*) AS vencidas
FROM tareas
WHERE estado = 'pendiente' AND fecha_vencimiento < TRUNC(SYSDATE);
