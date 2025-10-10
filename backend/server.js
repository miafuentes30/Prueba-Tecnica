// server.js
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import oracledb from "oracledb";
import fs from "node:fs";
import path from "node:path";

dotenv.config();

// --- config base ---
const {
  PORT = 3000,
  ORACLE_USER,
  ORACLE_PASSWORD,
  ORACLE_CONNECT_STRING,
} = process.env;

// Hace que los CLOB se devuelvan como strings (no como objetos LOB)
oracledb.fetchAsString = [oracledb.CLOB];

// Inicializa el cliente Oracle (evita DPI-1047)
const libDir = process.env.ORACLE_CLIENT_LIB_DIR; // p.ej. C:\Oracle\dbhomeXE\bin
if (libDir) {
  oracledb.initOracleClient({ libDir });
} else {
  oracledb.initOracleClient?.(); // usará PATH si ya lo agregaste
}

const app = express();
app.use(cors());
app.use(express.json());

// === util: leer SQL de /sql ===
const readSQL = (file) => fs.readFileSync(path.join("sql", file), "utf8");

// === conexión (pool) ===
let pool;
async function initDB() {
  pool = await oracledb.createPool({
    user: ORACLE_USER,
    password: ORACLE_PASSWORD,
    connectString: ORACLE_CONNECT_STRING,
    poolMin: 1,
    poolMax: 5,
    poolIncrement: 1,
  });
  console.log("Oracle pool OK");
}

process.on("SIGINT", async () => {
  try { await pool?.close(10); } finally { process.exit(0); }
});

// === helpers ===
// Convierte 'YYYY-MM-DD' -> Date (medianoche local)
const dateFromISOyyyyMMdd = (s) => (s ? new Date(`${s}T00:00:00`) : null);

// ========== Endpoints ==========

// GET /api/users
app.get("/api/users", async (_req, res) => {
  try {
    const sql = readSQL("users.sql").split(";")[0]; // primer SELECT
    const conn = await pool.getConnection();
    const result = await conn.execute(sql, {}, { outFormat: oracledb.OUT_FORMAT_OBJECT });
    await conn.close();
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "users_list_error" });
  }
});

// POST /api/users  { nombre, admin: boolean }
app.post("/api/users", async (req, res) => {
  try {
    const { nombre, admin } = req.body;
    if (!nombre || typeof nombre !== "string") {
      return res.status(400).json({ error: "nombre_required" });
    }
    const rol = admin ? "administrador" : "usuario";
    const parts = readSQL("users.sql").split(";"); // 0: SELECT, 1: INSERT
    const sql = parts[1];

    const conn = await pool.getConnection();
    const binds = {
      nombre,
      rol,
      id_out: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
    };
    const r = await conn.execute(sql, binds, { autoCommit: true });
    await conn.close();

    res.status(201).json({ id: r.outBinds.id_out[0], nombre_usuario: nombre, rol });
  } catch (err) {
    console.error(err);
    if (String(err).includes("ORA-00001")) { // unique constraint
      return res.status(409).json({ error: "usuario_duplicado" });
    }
    res.status(500).json({ error: "users_create_error" });
  }
});

// GET /api/tasks?userId=2&admin=Y
app.get("/api/tasks", async (req, res) => {
  try {
    const es_admin = (req.query.admin || "N").toUpperCase() === "Y" ? "Y" : "N";
    const usuario_id = Number(req.query.userId || 0);

    const sql = readSQL("tasks.sql").split(";")[0]; // SELECT con filtro admin/usuario
    const conn = await pool.getConnection();
    const result = await conn.execute(
      sql,
      { es_admin, usuario_id },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    await conn.close();
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "tasks_list_error" });
  }
});

// POST /api/tasks
// body: { titulo, descripcion, fecha_vencimiento:'YYYY-MM-DD', usuario_id, admin:boolean, userId:number }
app.post("/api/tasks", async (req, res) => {
  try {
    const { titulo, descripcion = "", fecha_vencimiento, usuario_id, admin, userId } = req.body;
    if (!titulo) return res.status(400).json({ error: "titulo_required" });
    if (!fecha_vencimiento) return res.status(400).json({ error: "fecha_vencimiento_required" });

    const due = dateFromISOyyyyMMdd(fecha_vencimiento);
    if (isNaN(due)) return res.status(400).json({ error: "fecha_vencimiento_invalid" });

    // Si no es admin, solo puede asignarse a sí mismo
    const finalUserId = (admin ? Number(usuario_id) : Number(userId)) || 0;
    if (!finalUserId) return res.status(403).json({ error: "usuario_asignacion_invalida" });

    const sql = readSQL("tasks.sql").split(";")[1]; // INSERT
    const conn = await pool.getConnection();
    const binds = {
      titulo,
      descripcion,
      estado: "pendiente",
      fecha_creacion: new Date(), // hoy
      fecha_vencimiento: due,
      usuario_id: finalUserId,
      id_out: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
    };
    const r = await conn.execute(sql, binds, { autoCommit: true });
    await conn.close();

    res.status(201).json({
      id: r.outBinds.id_out[0],
      titulo, descripcion, estado: "pendiente",
      fecha_creacion: new Date().toISOString().slice(0,10),
      fecha_vencimiento,
      usuario_id: finalUserId
    });
  } catch (err) {
    console.error(err);
    if (String(err).toUpperCase().includes("CHK_VENCIMIENTO")) {
      return res.status(400).json({ error: "fecha_vencimiento_menor_que_creacion" });
    }
    res.status(500).json({ error: "tasks_create_error" });
  }
});

// PATCH /api/tasks/:id/status  { estado: 'pendiente'|'completada' }
app.patch("/api/tasks/:id/status", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { estado } = req.body || {};
    if (!id) return res.status(400).json({ error: "id_required" });
    if (!["pendiente", "completada"].includes(estado)) {
      return res.status(400).json({ error: "estado_invalid" });
    }
    const sql = readSQL("tasks.sql").split(";")[2]; // UPDATE estado
    const conn = await pool.getConnection();
    const r = await conn.execute(sql, { id, estado }, { autoCommit: true });
    await conn.close();
    if (r.rowsAffected === 0) return res.status(404).json({ error: "task_not_found" });
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "tasks_update_status_error" });
  }
});

// GET /api/stats  (conteo por estado + vencidas)
app.get("/api/stats", async (_req, res) => {
  try {
    const parts = readSQL("tasks.sql").split(";");
    const sqlCountByStatus = parts[3];
    const sqlOverdue = parts[4];

    const conn = await pool.getConnection();
    const [r1, r2] = await Promise.all([
      conn.execute(sqlCountByStatus, {}, { outFormat: oracledb.OUT_FORMAT_OBJECT }),
      conn.execute(sqlOverdue, {}, { outFormat: oracledb.OUT_FORMAT_OBJECT }),
    ]);
    await conn.close();

    const counts = { pendiente: 0, completada: 0 };
    r1.rows.forEach(r => counts[String(r.ESTADO).toLowerCase()] = r.CANTIDAD);
    const vencidas = r2.rows[0]?.VENCIDAS || 0;

    res.json({
      pendientes: counts.pendiente || 0,
      completadas: counts.completada || 0,
      vencidas
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "stats_error" });
  }
});

// ===== exports para tests =====
export { app, initDB, pool };

// ===== arranque normal =====
if (process.env.NODE_ENV !== "test") {
  initDB().then(() => {
    app.listen(PORT, () => console.log(`API on http://localhost:${PORT}`));
  }).catch(err => {
    console.error("DB init error", err);
    process.exit(1);
  });
}
