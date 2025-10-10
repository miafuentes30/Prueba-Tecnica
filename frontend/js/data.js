// DATA.JS - Datos estaticos y utilidades de almacenamiento

// Usuarios del sistema
const USUARIOS = [
  { id: 1, nombre_usuario: 'Javier Rodas Rojas', rol: 'administrador' },
  { id: 2, nombre_usuario: 'Mia Fuentes',       rol: 'usuario' },
  { id: 3, nombre_usuario: 'Anggelie Velásquez',  rol: 'usuario' },
  { id: 4, nombre_usuario: 'Roberto Barreda',   rol: 'usuario' },
  { id: 5, nombre_usuario: 'Christa Obando',    rol: 'usuario' }
];

// Tareas iniciales
const TAREAS_INICIALES = [
  { id: 1, titulo: 'Revisar PR front-end', descripcion: 'Validar flujos y comentarios', estado: 'pendiente',  fecha_creacion: '2025-10-02', fecha_vencimiento: '2025-10-09', usuario_id: 2 },
  { id: 2, titulo: 'Migrar base de datos',  descripcion: 'Ajustar índices y llaves foráneas', estado: 'pendiente',  fecha_creacion: '2025-10-01', fecha_vencimiento: '2025-10-05', usuario_id: 4 }, // vencida
  { id: 3, titulo: 'Diseñar mockups',       descripcion: 'Pantallas de login y tasks', estado: 'pendiente',  fecha_creacion: '2025-10-04', fecha_vencimiento: '2025-10-12', usuario_id: 3 },
  { id: 4, titulo: 'Documentar API',        descripcion: 'Endpoints /tasks y /users', estado: 'completada', fecha_creacion: '2025-09-28', fecha_vencimiento: '2025-10-08', usuario_id: 1 },
  { id: 5, titulo: 'Configurar CI/CD',      descripcion: 'Pipeline con GitHub Actions', estado: 'pendiente',  fecha_creacion: '2025-09-30', fecha_vencimiento: '2025-10-07', usuario_id: 2 } // vencida
];

// Persistencia en localStorage
function obtenerTareas() {
  const tareasGuardadas = localStorage.getItem('tareas');
  if (tareasGuardadas) return JSON.parse(tareasGuardadas);
  localStorage.setItem('tareas', JSON.stringify(TAREAS_INICIALES));
  return TAREAS_INICIALES.slice();
}

function guardarTareas(tareas) {
  localStorage.setItem('tareas', JSON.stringify(tareas));
}

function obtenerUsuarios() {
  const usuariosGuardados = localStorage.getItem('usuarios');
  if (usuariosGuardados) return JSON.parse(usuariosGuardados);
  localStorage.setItem('usuarios', JSON.stringify(USUARIOS));
  return USUARIOS.slice();
}

function guardarUsuarios(usuarios) {
  localStorage.setItem('usuarios', JSON.stringify(usuarios));
}

function obtenerUsuarioPorId(id) {
  return obtenerUsuarios().find(u => u.id === id);
}

function esTareaVencida(fechaVencimiento, estado) {
  if (estado === 'completada') return false;
  const hoy = new Date(); hoy.setHours(0,0,0,0);
  const venc = new Date(fechaVencimiento); venc.setHours(0,0,0,0);
  return venc < hoy;
}

function formatearFecha(fecha) {
  const date = new Date(fecha);
  return date.toLocaleDateString('es-GT', { year: 'numeric', month: 'long', day: 'numeric' });
}

// Reset de datos de demostración
function resetDemo() {
  localStorage.removeItem('tareas');
  localStorage.removeItem('usuarios');
  localStorage.removeItem('usuarioActual');
  // Recargar datos iniciales para continuar en la misma sesion
  obtenerUsuarios(); obtenerTareas();
}
