-- DATA.SQL 
ALTER SESSION SET NLS_LENGTH_SEMANTICS='CHAR';

-- Insertar 3 usuarios (1 admin, 2 usuarios random)
INSERT INTO usuarios (nombre_usuario, rol) VALUES (N'Javier Rodas Rojas', 'administrador');
INSERT INTO usuarios (nombre_usuario, rol) VALUES (N'Mia Fuentes', 'usuario');
INSERT INTO usuarios (nombre_usuario, rol) VALUES (N'Anggelie Velázques', 'usuario');

-- Insertar 5 tareas con diferentes estados y fechas
-- Algunas tareas están vencidas intencionalmente para cumplir con el requisito
INSERT INTO tareas (titulo, descripcion, estado, fecha_creacion, fecha_vencimiento, usuario_id)
SELECT N'Completar informe',
       N'Hacer el reporte de lo realizado del mes anterior',
       'pendiente',
       TO_DATE('2025-09-15 10:00:00','YYYY-MM-DD HH24:MI:SS'),
       DATE '2025-09-30',
       id FROM usuarios WHERE nombre_usuario = N'Mia Fuentes';

INSERT INTO tareas (titulo, descripcion, estado, fecha_creacion, fecha_vencimiento, usuario_id)
SELECT N'Realizar documentación técnica',
       N'Actualizar la documentación del API',
       'completada',
       TO_DATE('2025-10-01 09:00:00','YYYY-MM-DD HH24:MI:SS'),
       DATE '2025-10-05',
       id FROM usuarios WHERE nombre_usuario = N'Mia Fuentes';

INSERT INTO tareas (titulo, descripcion, estado, fecha_creacion, fecha_vencimiento, usuario_id)
SELECT N'Hacer una reunión con el cliente',
       N'Realizar la reunión semanal con el cliente, mostrar los avances y hacer feedback',
       'pendiente',
       TO_DATE('2025-10-05 14:30:00','YYYY-MM-DD HH24:MI:SS'),
       DATE '2025-10-12',
       id FROM usuarios WHERE nombre_usuario = N'Anggelie Velázques';

INSERT INTO tareas (titulo, descripcion, estado, fecha_creacion, fecha_vencimiento, usuario_id)
SELECT N'Actualizar base de datos',
       N'Cambiar los registros antiguos al nuevo formato',
       'pendiente',
       TO_DATE('2025-09-20 08:00:00','YYYY-MM-DD HH24:MI:SS'),
       DATE '2025-10-01',
       id FROM usuarios WHERE nombre_usuario = N'Anggelie Velázques';

INSERT INTO tareas (titulo, descripcion, estado, fecha_creacion, fecha_vencimiento, usuario_id)
SELECT N'Capacitación al nuevo personal',
       N'Organizar sesión de onboarding para realizar capacitación',
       'completada',
       TO_DATE('2025-10-02 11:00:00','YYYY-MM-DD HH24:MI:SS'),
       DATE '2025-10-07',
       id FROM usuarios WHERE nombre_usuario = N'Javier Rodas Rojas';

COMMIT;

-- Verificar los datos insertados
SELECT COUNT(*) AS usuarios FROM usuarios;
SELECT COUNT(*) AS tareas   FROM tareas;

SELECT t.id, t.titulo, t.estado, t.fecha_vencimiento, u.nombre_usuario
FROM tareas t JOIN usuarios u ON t.usuario_id = u.id
ORDER BY t.fecha_vencimiento;
