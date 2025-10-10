import request from "supertest";
import { app, initDB, pool } from "../server.js";

beforeAll(async () => {
  process.env.NODE_ENV = "test";
  await initDB();
});

afterAll(async () => {
  await pool?.close(5);
});

describe("Tasks API", () => {
  test("GET /api/tasks (admin=Y) devuelve tareas y CLOB como string", async () => {
    const res = await request(app).get("/api/tasks?userId=1&admin=Y");
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    if (res.body.length) {
      const t = res.body[0];
      expect(t).toHaveProperty("ID");
      expect(t).toHaveProperty("TITULO");
      // DESCRIPCION ahora debe ser string por fetchAsString
      if (t.DESCRIPCION != null) {
        expect(typeof t.DESCRIPCION === "string").toBe(true);
      }
    }
  });

  test("POST /api/tasks crea, PATCH cambia estado, y se limpia", async () => {
    // crea como admin asignando a usuario 1 (ajusta si corresponde)
    const due = new Date();
    due.setDate(due.getDate() + 2);
    const iso = due.toISOString().slice(0,10);

    const create = await request(app).post("/api/tasks").send({
      titulo: "Tarea Test API",
      descripcion: "hecha por Jest",
      fecha_vencimiento: iso,
      usuario_id: 1,
      admin: true,
      userId: 1
    });
    expect(create.status).toBe(201);
    const newId = create.body.id;
    expect(newId).toBeTruthy();

    // patch -> completada
    const patch = await request(app).patch(`/api/tasks/${newId}/status`)
      .send({ estado: "completada" });
    expect(patch.status).toBe(200);

    // cleanup
    const conn = await pool.getConnection();
    await conn.execute(`DELETE FROM tareas WHERE id = :id`, { id: newId }, { autoCommit: true });
    await conn.close();
  });
});
