-- DATA.SQL 

-- Insertar 3 usuarios (1 admin, 2 usuarios random)
INSERT INTO usuarios (nombre_usuario, rol) VALUES
('Javier Rodas Rojas', 'administrador'),
('Mia Fuentes', 'usuario'),
('Anggelie Velázques ', 'usuario');

-- Insertar 5 tareas con diferentes estados y fechas
-- Nota: Algunas tareas están vencidas intencionalmente para cumplir con el requisito
INSERT INTO tareas (titulo, descripcion, estado, fecha_creacion, fecha_vencimiento, usuario_id) VALUES
(
    'Completar informe mensual',
    'Generar el reporte de ventas del mes anterior',
    'pendiente',
    '2025-09-15 10:00:00',
    '2025-09-30',  -- Vencida
    2  -- mia
),
(
    'Revisar documentación técnica',
    'Actualizar la documentación del API',
    'completada',
    '2025-10-01 09:00:00',
    '2025-10-05',  -- completada
    2  -- mia
),
(
    'Preparar presentación para cliente',
    'Crear slides para la reunión del próximo viernes',
    'pendiente',
    '2025-10-05 14:30:00',
    '2025-10-12',  -- con tiempo
    3  -- anggelie
),
(
    'Actualizar base de datos',
    'Migrar registros antiguos al nuevo formato',
    'pendiente',
    '2025-09-20 08:00:00',
    '2025-10-01',  -- vencida
    3  -- Anggelie
),
(
    'Capacitación de nuevo personal',
    'Organizar sesión de onboarding',
    'completada',
    '2025-10-02 11:00:00',
    '2025-10-07',  -- Completada 
    1  -- Javier
);

-- Verificar los datos insertados
SELECT 'Usuarios creados:' AS Info;
SELECT * FROM usuarios;

SELECT 'Tareas creadas:' AS Info;
SELECT t.id, t.titulo, t.estado, t.fecha_vencimiento, u.nombre_usuario 
FROM tareas t
JOIN usuarios u ON t.usuario_id = u.id
ORDER BY t.fecha_vencimiento;