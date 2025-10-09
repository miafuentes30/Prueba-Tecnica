-- QUERIES.SQL 

-- Listar todas las tareas ordenadas por fecha de vencimiento
SELECT 
    t.id,
    t.titulo,
    t.descripcion,
    t.estado,
    t.fecha_creacion,
    t.fecha_vencimiento,
    u.nombre_usuario AS usuario_asignado
FROM tareas t
INNER JOIN usuarios u ON t.usuario_id = u.id
ORDER BY t.fecha_vencimiento ASC;


-- Contar cuantas tareas están pendientes y completadas
SELECT 
    estado,
    COUNT(*) AS cantidad
FROM tareas
GROUP BY estado;

-- Alternativa en una fila
SELECT 
    SUM(CASE WHEN estado = 'pendiente' THEN 1 ELSE 0 END) AS tareas_pendientes,
    SUM(CASE WHEN estado = 'completada' THEN 1 ELSE 0 END) AS tareas_completadas,
    COUNT(*) AS total_tareas
FROM tareas;


-- Mostrar solo las tareas atrasadas
SELECT 
    t.id,
    t.titulo,
    t.descripcion,
    t.fecha_vencimiento,
    DATEDIFF(CURDATE(), t.fecha_vencimiento) AS dias_vencidos,
    u.nombre_usuario AS usuario_asignado
FROM tareas t
INNER JOIN usuarios u ON t.usuario_id = u.id
WHERE t.estado = 'pendiente' 
  AND t.fecha_vencimiento < CURDATE()
ORDER BY t.fecha_vencimiento ASC;


-- Mostrar las tareas asignadas a un usuario en sí
SELECT 
    t.id,
    t.titulo,
    t.descripcion,
    t.estado,
    t.fecha_creacion,
    t.fecha_vencimiento,
    u.nombre_usuario
FROM tareas t
INNER JOIN usuarios u ON t.usuario_id = u.id
WHERE u.nombre_usuario = 'mia'
ORDER BY t.fecha_vencimiento ASC;

-- Versión con parametro por ID
SELECT 
    t.id,
    t.titulo,
    t.descripcion,
    t.estado,
    t.fecha_creacion,
    t.fecha_vencimiento
FROM tareas t
WHERE t.usuario_id = :usuario_id  -- Reemplazar con el ID del usuario que se deba verificar
ORDER BY t.fecha_vencimiento ASC;


-- Mostrar todas las tareas (solo el admin puede ver)
SELECT 
    t.id,
    t.titulo,
    t.descripcion,
    t.estado,
    t.fecha_creacion,
    t.fecha_vencimiento,
    u.nombre_usuario AS usuario_asignado,
    u.rol AS rol_usuario
FROM tareas t
INNER JOIN usuarios u ON t.usuario_id = u.id
ORDER BY t.fecha_vencimiento ASC;

-- Consulta para verificar si un usuario es administrador
SELECT 
    id,
    nombre_usuario,
    rol,
    CASE 
        WHEN rol = 'administrador' THEN TRUE 
        ELSE FALSE 
    END AS es_administrador
FROM usuarios
WHERE nombre_usuario = 'admin';  -- Reemplazar con el usuario actual