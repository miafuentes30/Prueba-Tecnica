import oracledb from "oracledb";
import dotenv from "dotenv"; dotenv.config();

const libDir = process.env.ORACLE_CLIENT_LIB_DIR;
if (libDir) oracledb.initOracleClient({ libDir });

const cs = process.env.ORACLE_CONNECT_STRING; // localhost:1521/XEPDB1
const user = process.env.ORACLE_USER;        // app
const pass = process.env.ORACLE_PASSWORD;    // Colocar aca su contraseña

const conn = await oracledb.getConnection({ user, password: pass, connectString: cs });
const r = await conn.execute("SELECT 'OK' AS status FROM dual");
console.log(r.rows);
await conn.close();
