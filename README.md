# Prueba Técnica – Tareas (Oracle + Node + Frontend)

Proyecto full‑stack que gestiona usuarios y tareas con control por rol (usuario/administrador), estadísticas, filtros, y CRUD completo. Backend en Node.js + Express + OracleDB, base de datos en Oracle XE, y frontend HTML/CSS/JSintegrando con la API.

---

## structura del repositorio

```
.
├─ backend/
│  ├─ sql/
│  │  ├─ tasks.sql          # Consultas SQL de tareas (listado/stats/CRUD/permiso)
│  │  └─ users.sql          # Consultas SQL de usuarios (listado/insert/validación)
│  ├─ tests/                # (Opcional) pruebas con Jest
│  │  ├─ connection.mjs     # Helper de conexión para tests
│  │  ├─ tasks.test.js
│  │  └─ users.test.js
│  ├─ .env.example          # Plantilla de variables
│  ├─ jest.config.js
│  ├─ package.json
│  └─ server.js             # Servidor Express (ESM) + conexión Oracle
├─ database/
│  ├─ schema.sql            # DDL: tablas, claves, checks e índices
│  ├─ data.sql              # Datos semilla de usuarios y tareas
│  └─ queries.sql           # Consultas de apoyo / verificación
├─ frontend/
│  ├─ css/
│  │  └─ styles.css         # Estilos (cards, badges, micro‑interacciones)
│  ├─ js/
│  │  ├─ api.js             # Cliente HTTP hacia el backend
│  │  ├─ app.js             # Lógica de UI (render, filtros, eventos)
│  │  ├─ auth.js            # Selección/gestión de sesión
│  │  └─ data.js            # Utilidades y helpers de datos
│  └─ index.html            # UI (Login, estadísticas, filtros, lista, formularios)
├─ .gitignore
└─ README.md
```


## Requisitos previos

- **Oracle Database 21c XE** o equivalente (con `XEPDB1` abierto).
- **Node.js 18+** (probado en 18/20).
- **Instant Client / oracledb** (el paquete `oracledb` requiere librerías nativas).  
  - En Windows: instala **Oracle Instant Client** y agrega su carpeta al `PATH`.
- **DBeaver** (opcional) para inspección.

---

## Configuración de la Base de Datos

1. Abre SQL*Plus o una herramienta compatible y conéctate al contenedor:
   ```sql
   -- Como SYSDBA
   SHOW PDBS;
   ALTER SESSION SET CONTAINER = XEPDB1;
   ```
2. Crea el usuario de la app (si aún no existe):
   ```sql
   CREATE USER app IDENTIFIED BY "app_pwd"
     DEFAULT TABLESPACE USERS
     QUOTA UNLIMITED ON USERS;
   GRANT CONNECT, RESOURCE TO app;
   ```
3. Ejecuta los scripts en este orden (como `app`):
   ```sql
   -- DDL
   @schema.sql
   -- Datos de ejemplo
   @data.sql
   -- Consultas de apoyo (opcional)
   @queries.sql
   ```

> Si usa DBeaver, crea una conexión a `XEPDB1`, inicia sesión como `app/app_pwd`, y ejecuta los scripts en el editor SQL.

---

## Configuración del Backend

Crea un archivo `.env` en `Backend/` basado en este ejemplo:

```env
# Backend/.env
PORT=3000
ORACLE_USER=app
ORACLE_PASSWORD=app_pwd
ORACLE_CONNECT_STRING=localhost/XEPDB1
CORS_ORIGIN=http://localhost:5173,http://127.0.0.1:5173,http://localhost:5500
LOG_LEVEL=info
```

Instala dependencias y ejecuta:

```bash
cd Backend
npm install
node server.js 
# npm run start   /esta es otra opción
```

> El servidor expone `http://localhost:3000/api` por defecto.

---

## Uso del Frontend

Opción sencilla con **Live Server** (VS Code) o un servidor estático:

```bash
# ejemplo con http-server (global o con npx)
npx http-server . -p 5173 -c-1
# abre http://localhost:5173/Frontend/index.html
```

En `Frontend/api.js`, asegurarse de que `API_URL` apunte a su backend:

```js
export const API_URL = "http://localhost:3000/api";
export const USE_API = true;
```

---

## Probar la API (ejemplos `curl`)

Listar usuarios:
```bash
curl http://localhost:3000/api/users
```

Crear usuario:
```bash
curl -X POST http://localhost:3000/api/users \
  -H "Content-Type: application/json" \
  -d '{"nombre_usuario":"Nuevo Usuario","rol":"usuario"}'
```

Listar tareas como **admin**:
```bash
curl "http://localhost:3000/api/tasks?admin=Y&userId=1"
```

Listar tareas como **usuario** (id=2):
```bash
curl "http://localhost:3000/api/tasks?admin=N&userId=2"
```

Crear tarea:
```bash
curl -X POST http://localhost:3000/api/tasks \
  -H "Content-Type: application/json" \
  -d '{"titulo":"Revisión de endpoints","descripcion":"Repasar PUT/PATCH/DELETE","estado":"pendiente","fecha_vencimiento":"2025-10-20","usuario_id":2}'
```

Marcar como **completada**:
```bash
curl -X PATCH "http://localhost:3000/api/tasks/5/status?admin=N&userId=2" \
  -H "Content-Type: application/json" \
  -d '{"estado":"completada"}'
```

Actualizar una tarea (PUT):
```bash
curl -X PUT "http://localhost:3000/api/tasks/5?admin=N&userId=2" \
  -H "Content-Type: application/json" \
  -d '{"titulo":"Revisión final","descripcion":"Quitar duplicados y ajustar stats","estado":"pendiente","fecha_vencimiento":"2025-10-21"}'
```

Eliminar (con permisos):
```bash
curl -X DELETE "http://localhost:3000/api/tasks/5?admin=Y&userId=1"
```

Estadísticas:
```bash
curl "http://localhost:3000/api/stats?admin=N&userId=2"
```

---

## Flujo funcional esperado

1. **Login**: elige un usuario (los administradores tienen una insignia **Admin**).
2. **Dashboard**: se cargan estadísticas (pendientes, completadas, vencidas).
3. **Filtros**: clic en tarjetas de estadísticas o usa el selector de usuario (solo admin).
4. **CRUD**:
   - Crear tarea (asignable si eres admin).
   - Marcar completada (checkbox).
   - Eliminar con el icono de basura (permiso requerido).
5. **Validaciones**: el backend y la base validan fechas y estados; el frontend evita inputs vacíos.

---