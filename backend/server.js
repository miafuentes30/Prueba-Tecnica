/**
 * Servidor Express + OracleDB
 *
 * Descripción: Capa backend de la app de tareas. Expone endpoints REST (/api/*) y gestiona el pool de conexiones a Oracle. Incluye utilidades para leer SQL de archivos, normalizar resultados y controlar CORS/JSON.
 *
 * Autoría: generado con ayuda de ChatGPT (documentación)
 * Fecha: 2025-10-10 21:22
 * 
 * Notas:
 *  - Variables de entorno usadas: PORT, ORACLE_USER, ORACLE_PASSWORD, ORACLE_CONNECT_STRING.
 *  - Puntos clave: initDB (pool Oracle), readSQL/sqlStmt (carga y división de scripts SQL), cleanOracleResult (normalización).
 *  - Rutas principales: /api/health, /api/users, /api/tasks, /api/stats.
 */
// server.js (ESM)
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import oracledb from "oracledb";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

dotenv.config();

// __dirname para ESM
const __filename = fileURLToPath(import.meta.url);
const __dirname  = path.dirname(__filename);

// -------- Config --------
const {
  PORT = 3000,
  ORACLE_USER,
  ORACLE_PASSWORD,
  ORACLE_CONNECT_STRING,
} = process.env;

oracledb.outFormat = oracledb.OUT_FORMAT_OBJECT;
oracledb.fetchAsString = [ oracledb.CLOB ];

// -------- App --------
const app = express();
app.use(cors());
app.use(express.json());

// -------- Utils --------
function readSQL(filename) {
  const full = path.join(__dirname, "sql", filename);
  if (!fs.existsSync(full)) throw new Error(`[SQL] No se encontró: ${full}`);
  const text = fs.readFileSync(full, "utf8");
  return text.replace(/^\uFEFF/, ""); 
}

function splitStatements(sqlText) {
  // Primero elimina comentarios de una línea (-- ...)
  const withoutLineComments = sqlText.replace(/--.*$/gm, "");
  
  // Luego divide por punto y coma y limpia
  return withoutLineComments
    .split(";")
    .map(s => s.trim())
    .filter(s => s.length > 0);
}

function sqlStmt(filename, index) {
  const stmts = splitStatements(readSQL(filename));
  const sql = stmts[index];
  if (typeof sql !== "string" || sql.trim().length === 0) {
    throw new Error(`[SQL] Statement #${index} vacío o inválido en ${filename}`);
  }
  return sql;
}

// Función para limpiar resultados de Oracle DB
function cleanOracleResult(result) {
  if (!result) return result;
  
  if (Array.isArray(result.rows)) {
    return result.rows.map(row => {
      const cleanRow = {};
      for (const [key, value] of Object.entries(row)) {
        // Convertir objetos de fecha a string ISO
        if (value instanceof Date) {
          cleanRow[key] = value.toISOString();
        } 
        // Convertir Buffer a string si es necesario
        else if (value && typeof value === 'object' && value.type === 'Buffer') {
          cleanRow[key] = value.toString();
        }
        // Mantener otros valores primitivos
        else if (value === null || typeof value !== 'object') {
          cleanRow[key] = value;
        }
        // Para objetos complejos, convertirlos a string o null
        else {
          // Si ya es un objeto pero no fecha/buffer, intenta JSON
          try {
            const json = JSON.stringify(value);
            cleanRow[key] = json === '{}' ? null : json; // evita "[object Object]"
          } catch {
            cleanRow[key] = value?.toString?.() ?? null;
          }
        }
      }
      return cleanRow;
    });
  }
  
  return result;
}

// -------- Pool --------
let pool;
async function initDB() {
  if (!pool) {
    pool = await oracledb.createPool({
      user: ORACLE_USER,
      password: ORACLE_PASSWORD,
      connectString: ORACLE_CONNECT_STRING,
      poolMin: 1,
      poolMax: 5,
      poolIncrement: 1,
      queueTimeout: 60000,
    });
    console.log("[DB] Pool iniciado");
  }
  return pool;
}

// -------- Rutas --------
// Endpoint de salud para verificar que el servicio responde
app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "tareas-api" });
});

// --- Módulo de usuarios: CRUD y listados ---

// ==== USUARIOS ====
// users.sql:
// 0: SELECT lista
// 1: INSERT usuario
// Lista usuarios (SELECT)
app.get("/api/users", async (_req, res) => {
  let conn;
  try {
    const SELECT_USERS = sqlStmt("users.sql", 0);
    conn = await pool.getConnection();
    const r = await conn.execute(SELECT_USERS);
    const cleanedResults = cleanOracleResult(r);
    res.json(cleanedResults);
  } catch (err) {
    console.error("GET /api/users error:", err);
    res.status(500).json({ error: "users_list_error" });
  } finally {
    if (conn) try { await conn.close(); } catch {}
  }
});

// Crea un usuario (INSERT)
app.post("/api/users", async (req, res) => {
  let conn;
  try {
    const { nombre, admin } = req.body || {};
    if (!nombre || typeof nombre !== "string") {
      return res.status(400).json({ error: "nombre_required" });
    }
    const rol = admin ? "administrador" : "usuario";
    const INSERT_USER = sqlStmt("users.sql", 1);

    conn = await pool.getConnection();
    const id_out = { type: oracledb.NUMBER, dir: oracledb.BIND_OUT };
    await conn.execute(
      INSERT_USER,
      { nombre, rol, id_out },
      { autoCommit: true }
    );

    res.status(201).json({
      id: id_out.val,
      nombre_usuario: nombre,
      rol,
      fecha_creacion: new Date().toISOString().slice(0,10),
    });
  } catch (err) {
    console.error("POST /api/users error:", err);
    res.status(500).json({ error: "users_create_error" });
  } finally {
    if (conn) try { await conn.close(); } catch {}
  }
});

// --- Módulo de tareas: CRUD, listado y lógica de negocio ---

// ==== TAREAS ====
// tasks.sql:
// 0: SELECT lista
// 1: INSERT
// 2: UPDATE
// 3: DELETE
// 4: STATS por estado
// 5: STATS vencidas
// Lista tareas con control por rol (admin vs usuario)
app.get("/api/tasks", async (req, res) => {
  let conn;
  try {
    const es_admin = (req.query.admin || "N").toUpperCase() === "Y" ? "Y" : "N";
    const usuario_id = Number(req.query.userId || 0);

    const SELECT_TASKS = sqlStmt("tasks.sql", 0);
    console.log("[DBG] SELECT_TASKS =", SELECT_TASKS.slice(0, 80));

    conn = await pool.getConnection();
    const r = await conn.execute(SELECT_TASKS, { es_admin, usuario_id });
    const cleanedResults = cleanOracleResult(r);
    res.json(cleanedResults);
  } catch (err) {
    console.error("GET /api/tasks error:", err);
    res.status(500).json({ error: "tasks_list_error" });
  } finally {
    if (conn) try { await conn.close(); } catch {}
  }
});

app.post("/api/tasks", async (req, res) => {
  let conn;
  try {
    const {
      titulo,
      descripcion = "",
      estado = "pendiente",
      fecha_creacion,
      fecha_vencimiento,
      usuario_id,
    } = req.body || {};

    if (!titulo || !usuario_id || !fecha_vencimiento) {
      return res.status(400).json({ error: "missing_fields" });
    }

    const INSERT_TASK = sqlStmt("tasks.sql", 1);
    conn = await pool.getConnection();

    const id_out = { type: oracledb.NUMBER, dir: oracledb.BIND_OUT };
    await conn.execute(
      INSERT_TASK,
      {
        titulo,
        descripcion,
        estado,
        fecha_creacion: fecha_creacion ? new Date(fecha_creacion) : new Date(),
        fecha_vencimiento: new Date(fecha_vencimiento),
        usuario_id,
        id_out,
      },
      { autoCommit: true }
    );

    res.status(201).json({
      id: id_out.val,
      titulo, descripcion, estado,
      fecha_creacion: (fecha_creacion ? new Date(fecha_creacion) : new Date()).toISOString().slice(0,10),
      fecha_vencimiento,
      usuario_id,
    });
  } catch (err) {
    console.error("POST /api/tasks error:", err);
    res.status(500).json({ error: "tasks_create_error" });
  } finally {
    if (conn) try { await conn.close(); } catch {}
  }
});

// --- Módulo de estadísticas: agregados por estado/fecha ---

// ==== STATS ====
app.post("/api/tasks", async (req, res) => {
  let conn;
  try {
    const {
      titulo,
      descripcion = "",
      estado = "pendiente",
      fecha_creacion,
      fecha_vencimiento,
      usuario_id,
    } = req.body || {};

    console.log("Datos recibidos para crear tarea:", req.body);

    if (!titulo || !usuario_id || !fecha_vencimiento) {
      console.log("Faltan campos requeridos:", { titulo, usuario_id, fecha_vencimiento });
      return res.status(400).json({ error: "missing_fields" });
    }

    const INSERT_TASK = sqlStmt("tasks.sql", 1);
    conn = await pool.getConnection();

    const id_out = { type: oracledb.NUMBER, dir: oracledb.BIND_OUT };
    await conn.execute(
      INSERT_TASK,
      {
        titulo,
        descripcion,
        estado,
        fecha_creacion: fecha_creacion ? new Date(fecha_creacion) : new Date(),
        fecha_vencimiento: new Date(fecha_vencimiento),
        usuario_id,
        id_out,
      },
      { autoCommit: true }
    );

    console.log("Tarea creada exitosamente, ID:", id_out.val);

    res.status(201).json({
      id: id_out.val,
      titulo, descripcion, estado,
      fecha_creacion: (fecha_creacion ? new Date(fecha_creacion) : new Date()).toISOString().slice(0,10),
      fecha_vencimiento,
      usuario_id,
    });
  } catch (err) {
    console.error("POST /api/tasks error:", err);
    res.status(500).json({ error: "tasks_create_error" });
  } finally {
    if (conn) try { await conn.close(); } catch {}
  }
});

app.get("/api/stats", async (req, res) => {
  let conn;
  try {
    const es_admin = (req.query.admin || "N").toUpperCase() === "Y" ? "Y" : "N";
    const usuario_id = Number(req.query.userId || 0);

    const STATS_POR_ESTADO = sqlStmt("tasks.sql", 4);
    const STATS_VENCIDAS   = sqlStmt("tasks.sql", 5);

    conn = await pool.getConnection();

    const r1 = await conn.execute(STATS_POR_ESTADO, { es_admin, usuario_id });
    const r2 = await conn.execute(STATS_VENCIDAS,   { es_admin, usuario_id });

    const porEstado = cleanOracleResult(r1) || [];
    const vencidasRow = (cleanOracleResult(r2) || [])[0] || {};
    const vencidas = vencidasRow.CANTIDAD ?? vencidasRow.cantidad ?? 0;

    res.json({ porEstado, vencidas });
  } catch (err) {
    console.error("GET /api/stats error:", err);
    res.status(500).json({ error: "stats_error" });
  } finally {
    if (conn) try { await conn.close(); } catch {}
  }
});

// Actualizar estado de tarea
app.patch("/api/tasks/:id/status", async (req, res) => {
  let conn;
  try {
    const taskId = Number(req.params.id);
    const { estado } = req.body;

    console.log("Actualizando estado de tarea:", { taskId, estado });

    if (!estado || !['pendiente', 'completada'].includes(estado)) {
      return res.status(400).json({ error: "estado_invalido" });
    }

    const UPDATE_STATUS = `
      UPDATE tareas 
      SET estado = :estado 
      WHERE id = :id
    `;

    conn = await pool.getConnection();
    const result = await conn.execute(
      UPDATE_STATUS,
      { estado, id: taskId },
      { autoCommit: true }
    );

    console.log("Estado actualizado, filas afectadas:", result.rowsAffected);

    res.json({ ok: true, id: taskId, estado });
  } catch (err) {
    console.error("PATCH /api/tasks/:id/status error:", err);
    res.status(500).json({ error: "task_update_status_error" });
  } finally {
    if (conn) try { await conn.close(); } catch {}
  }
});

// Actualizar tarea completa
app.put("/api/tasks/:id", async (req, res) => {
  let conn;
  try {
    const taskId = Number(req.params.id);
    const { titulo, descripcion, estado, fecha_vencimiento } = req.body;

    console.log("Actualizando tarea completa:", { taskId, ...req.body });

    const UPDATE_TASK = `
      UPDATE tareas 
      SET titulo = :titulo,
          descripcion = :descripcion,
          estado = :estado,
          fecha_vencimiento = :fecha_vencimiento
      WHERE id = :id
    `;

    conn = await pool.getConnection();
    const result = await conn.execute(
      UPDATE_TASK,
      { 
        titulo, 
        descripcion, 
        estado, 
        fecha_vencimiento: new Date(fecha_vencimiento),
        id: taskId 
      },
      { autoCommit: true }
    );

    console.log("Tarea actualizada, filas afectadas:", result.rowsAffected);

    res.json({ ok: true, id: taskId });
  } catch (err) {
    console.error("PUT /api/tasks/:id error:", err);
    res.status(500).json({ error: "task_update_error" });
  } finally {
    if (conn) try { await conn.close(); } catch {}
  }
});

// DELETE /api/tasks/:id  -> admin borra cualquiera; usuario borra solo las suyas
app.delete("/api/tasks/:id", async (req, res) => {
  let conn;
  try {
    const id = Number(req.params.id);
    if (!id) return res.status(400).json({ error: "id_invalido" });

    const es_admin = (req.query.admin || "N").toUpperCase() === "Y" ? "Y" : "N";
    const usuario_id = Number(req.query.userId || 0);

    const SQL_DELETE = sqlStmt("tasks.sql", 6);

    conn = await pool.getConnection();
    const result = await conn.execute(SQL_DELETE, { id, es_admin, usuario_id }, { autoCommit: true });

    // result.rowsAffected === 0 => no existía o no tenías permiso
    if (result.rowsAffected === 0) {
      return res.status(404).json({ error: "no_encontrado_o_sin_permiso" });
    }
    res.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/tasks/:id error:", err);
    res.status(500).json({ error: "delete_error" });
  } finally {
    if (conn) try { await conn.close(); } catch {}
  }
});


// -------- Export / bootstrap --------
export { app, initDB, pool };

if (process.env.NODE_ENV !== "test") {
  initDB()
    .then(() => app.listen(PORT, () => console.log(`API escuchando en http://localhost:${PORT}`)))
    .catch((err) => {
      console.error("DB init error", err);
      process.exit(1);
    });
}