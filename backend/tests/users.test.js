// tests/users.test.js
import request from "supertest";
import { jest } from "@jest/globals";
import { app, initDB /*, pool*/ } from "../server.js";

jest.setTimeout(20000);

beforeAll(async () => {
  process.env.NODE_ENV = "test";
  await initDB();
});

describe("Users API", () => {
  test("GET /api/users devuelve lista", async () => {
    const res = await request(app).get("/api/users");
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0);
    const u = res.body[0];
    expect(u).toHaveProperty("ID");
    expect(u).toHaveProperty("NOMBRE_USUARIO");
    expect(u).toHaveProperty("ROL");
  });

  test("POST /api/users crea usuario y evita duplicados", async () => {
    const nombre = "Usuario Test " + Math.floor(Math.random() * 1e6);

    // Silencia el error de restricción única para mantener limpia la salida
    const origErr = console.error;
    console.error = () => {};

    const r1 = await request(app).post("/api/users").send({ nombre, admin: false });
    expect(r1.status).toBe(201);
    const newId = r1.body.id;

    const r2 = await request(app).post("/api/users").send({ nombre, admin: false });
    expect(r2.status).toBe(409);

    console.error = origErr;

    // cleanup
    const { pool } = await import("../server.js");
    const conn = await pool.getConnection();
    await conn.execute(`DELETE FROM usuarios WHERE id = :id`, { id: newId }, { autoCommit: true });
    await conn.close();
  });
});
