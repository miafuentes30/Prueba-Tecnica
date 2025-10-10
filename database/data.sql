-- DATA.SQL 

-- Insertar 3 usuarios (1 admin, 2 usuarios random)
INSERT INTO usuarios (nombre_usuario, rol) VALUES ('Javier Rodas Rojas', 'administrador');
INSERT INTO usuarios (nombre_usuario, rol) VALUES ('Mia Fuentes',        'usuario');
INSERT INTO usuarios (nombre_usuario, rol) VALUES ('Anggelie Velázques ', 'usuario');

-- Insertar 5 tareas con diferentes estados y fechas
-- Nota: Algunas tareas están vencidas intencionalmente para cumplir con el requisito
INSERT INTO tareas (titulo, descripcion, estado, fecha_creacion, fecha_vencimiento, usuario_id)
SELECT 'Completar informe',
       'Hacer el reporte de lo realizado del mes anterior',
       'pendiente',
       TO_DATE('2025-09-15 10:00:00','YYYY-MM-DD HH24:MI:SS'),
       DATE '2025-09-30',
       id FROM usuarios WHERE nombre_usuario = 'Mia Fuentes';

INSERT INTO tareas (titulo, descripcion, estado, fecha_creacion, fecha_vencimiento, usuario_id)
SELECT 'Realizar documentación técnica',
       'Actualizar la documentación del API',
       'completada',
       TO_DATE('2025-10-01 09:00:00','YYYY-MM-DD HH24:MI:SS'),
       DATE '2025-10-05',
       id FROM usuarios WHERE nombre_usuario = 'Mia Fuentes';

INSERT INTO tareas (titulo, descripcion, estado, fecha_creacion, fecha_vencimiento, usuario_id)
SELECT 'Hacer una reunión con el cliente',
       'Realizar la reunión semanal con el cliente, mostrar los avances y hacer feedback',
       'pendiente',
       TO_DATE('2025-10-05 14:30:00','YYYY-MM-DD HH24:MI:SS'),
       DATE '2025-10-12',
       id FROM usuarios WHERE nombre_usuario = 'Anggelie Velázques ';

INSERT INTO tareas (titulo, descripcion, estado, fecha_creacion, fecha_vencimiento, usuario_id)
SELECT 'Actualizar base de datos',
       'Cambiar los registros antiguos al nuevo formato',
       'pendiente',
       TO_DATE('2025-09-20 08:00:00','YYYY-MM-DD HH24:MI:SS'),
       DATE '2025-10-01',
       id FROM usuarios WHERE nombre_usuario = 'Anggelie Velázques ';

INSERT INTO tareas (titulo, descripcion, estado, fecha_creacion, fecha_vencimiento, usuario_id)
SELECT 'Capacitación al nuevo personal',
       'Organizar sesión de onboarding para realizar capacitación',
       'completada',
       TO_DATE('2025-10-02 11:00:00','YYYY-MM-DD HH24:MI:SS'),
       DATE '2025-10-07',
       id FROM usuarios WHERE nombre_usuario = 'Javier Rodas Rojas';

COMMIT;

-- Verificar los datos insertados
SELECT COUNT(*) AS usuarios FROM usuarios;
SELECT COUNT(*) AS tareas   FROM tareas;

SELECT t.id, t.titulo, t.estado, t.fecha_vencimiento, u.nombre_usuario
FROM tareas t JOIN usuarios u ON t.usuario_id = u.id
ORDER BY t.fecha_vencimiento;
