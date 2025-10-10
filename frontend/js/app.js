// APP.JS - Logica Principal

let tareas = [];
let filtroUsuarioActual = 'todos';

function inicializarApp() {
  cargarTareas();
  configurarEventListeners();
  configurarFiltroUsuario();
  poblarSelectAsignacion();
  actualizarEstadisticas();
  renderizarTareas();
}

function cargarTareas() { tareas = obtenerTareas(); }

function configurarEventListeners() {
  const btnCerrarSesion = document.getElementById('btn-cerrar-sesion');
  if (btnCerrarSesion) btnCerrarSesion.addEventListener('click', cerrarSesion);

  const filtroUsuario = document.getElementById('filtro-usuario');
  if (filtroUsuario) {
    filtroUsuario.addEventListener('change', (e) => {
      filtroUsuarioActual = e.target.value;
      renderizarTareas();
    });
  }

  const btnNuevoUsuario = document.getElementById('btn-nuevo-usuario');
  if (btnNuevoUsuario) btnNuevoUsuario.addEventListener('click', toggleFormUsuario);

  const btnGuardarUsuario = document.getElementById('btn-guardar-usuario');
  if (btnGuardarUsuario) btnGuardarUsuario.addEventListener('click', crearNuevoUsuario);

  const btnCancelarUsuario = document.getElementById('btn-cancelar-usuario');
  if (btnCancelarUsuario) btnCancelarUsuario.addEventListener('click', () => {
    document.getElementById('form-nuevo-usuario').classList.add('hidden');
  });

  const btnCrearTarea = document.getElementById('btn-crear-tarea');
  if (btnCrearTarea) btnCrearTarea.addEventListener('click', crearNuevaTarea);

  const btnRestaurarDemo = document.getElementById('btn-restaurar-demo');
  if (btnRestaurarDemo) btnRestaurarDemo.addEventListener('click', () => {
    if (confirm('Esto restaurará los datos de demostración. ¿Continuar?')) {
      resetDemo();
      inicializarAuth();
    }
  });
}

function configurarFiltroUsuario() {
  const filtroUsuario = document.getElementById('filtro-usuario');
  const btnNuevoUsuario = document.getElementById('btn-nuevo-usuario');
  filtroUsuario.innerHTML = '';

  const optionTodos = document.createElement('option');
  optionTodos.value = 'todos';
  optionTodos.textContent = esAdministrador() ? 'Todos los usuarios' : 'Mis tareas';
  filtroUsuario.appendChild(optionTodos);

  const usuarios = obtenerUsuarios();
  if (esAdministrador()) {
    usuarios.forEach(usuario => {
      const option = document.createElement('option');
      option.value = usuario.id;
      option.textContent = usuario.nombre_usuario;
      filtroUsuario.appendChild(option);
    });
    btnNuevoUsuario.classList.remove('hidden');
  } else {
    btnNuevoUsuario.classList.add('hidden');
  }
}

function poblarSelectAsignacion() {
  const select = document.getElementById('tarea-usuario');
  if (!select) return;
  select.innerHTML = '';
  const usuarios = obtenerUsuarios();
  usuarios.forEach(u => {
    const opt = document.createElement('option');
    opt.value = u.id;
    opt.textContent = u.nombre_usuario;
    select.appendChild(opt);
  });
  // Si no es admin, bloquear asignación distinta al usuario actual
  if (!esAdministrador()) {
    select.value = obtenerUsuarioActual().id;
    select.disabled = true;
  } else {
    select.disabled = false;
  }
}

function actualizarEstadisticas() {
  const pendientes = tareas.filter(t => t.estado === 'pendiente').length;
  const completadas = tareas.filter(t => t.estado === 'completada').length;
  const vencidas = tareas.filter(t => esTareaVencida(t.fecha_vencimiento, t.estado)).length;
  document.getElementById('stat-pendientes').textContent = pendientes;
  document.getElementById('stat-completadas').textContent = completadas;
  document.getElementById('stat-vencidas').textContent = vencidas;
}

function obtenerTareasFiltradas() {
  return tareas.filter(tarea => {
    if (esAdministrador() && filtroUsuarioActual === 'todos') return true;
    if (filtroUsuarioActual === 'todos') return tarea.usuario_id === obtenerUsuarioActual().id;
    return tarea.usuario_id === parseInt(filtroUsuarioActual);
  }).sort((a,b) => a.fecha_vencimiento.localeCompare(b.fecha_vencimiento));
}

function renderizarTareas() {
  const container = document.getElementById('tareas-container');
  const tareasFiltradas = obtenerTareasFiltradas();
  if (tareasFiltradas.length === 0) {
    container.innerHTML = `<div class="empty-state"><p>No hay tareas para mostrar</p></div>`;
    return;
  }
  container.innerHTML = '';
  tareasFiltradas.forEach(t => container.appendChild(crearElementoTarea(t)));
}

function crearElementoTarea(tarea) {
  const div = document.createElement('div');
  const vencida = esTareaVencida(tarea.fecha_vencimiento, tarea.estado);
  const completada = tarea.estado === 'completada';
  const usuario = obtenerUsuarioPorId(tarea.usuario_id);
  let claseEstado = 'tarea-item';
  if (vencida) claseEstado += ' tarea-vencida';
  if (completada) claseEstado += ' tarea-completada';
  div.className = claseEstado;
  div.innerHTML = `
    <div class="tarea-checkbox">
      <input type="checkbox" ${completada ? 'checked' : ''} onchange="toggleEstadoTarea(${tarea.id})">
    </div>
    <div class="tarea-content">
      <h3 class="tarea-titulo ${completada ? 'tachado' : ''}">${tarea.titulo}</h3>
      <p class="tarea-descripcion">${tarea.descripcion || ''}</p>
      <div class="tarea-meta">
        <span class="meta-item">
          <svg class="icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path>
          </svg>
          ${usuario ? usuario.nombre_usuario : 'Sin asignar'}
        </span>
        <span class="meta-item ${vencida ? 'texto-rojo' : ''}">
          <svg class="icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
          </svg>
          ${formatearFecha(tarea.fecha_vencimiento)} ${vencida ? ' - ¡VENCIDA!' : ''}
        </span>
        <span class="badge ${completada ? 'badge-completada' : 'badge-pendiente'}">${tarea.estado}</span>
      </div>
    </div>`;
  return div;
}

function toggleEstadoTarea(tareaId) {
  const idx = tareas.findIndex(t => t.id === tareaId);
  if (idx !== -1) {
    tareas[idx].estado = (tareas[idx].estado === 'pendiente') ? 'completada' : 'pendiente';
    guardarTareas(tareas);
    actualizarEstadisticas();
    renderizarTareas();
  }
}

function toggleFormUsuario() {
  const form = document.getElementById('form-nuevo-usuario');
  form.classList.toggle('hidden');
  if (!form.classList.contains('hidden')) {
    document.getElementById('nuevo-usuario-nombre').value = '';
    document.getElementById('nuevo-usuario-admin').checked = false;
  }
}

function crearNuevoUsuario() {
  if (!esAdministrador()) { alert('Solo admins pueden crear usuarios'); return; }
  const nombre = document.getElementById('nuevo-usuario-nombre').value.trim();
  const esAdmin = document.getElementById('nuevo-usuario-admin').checked;
  if (!nombre) { alert('Ingresa un nombre de usuario'); return; }
  const usuarios = obtenerUsuarios();
  if (usuarios.find(u => u.nombre_usuario.toLowerCase() === nombre.toLowerCase())) {
    alert('El usuario ya existe'); return;
  }
  const nuevo = { id: Math.max(0, ...usuarios.map(u => u.id)) + 1, nombre_usuario: nombre, rol: esAdmin ? 'administrador' : 'usuario' };
  usuarios.push(nuevo);
  guardarUsuarios(usuarios);
  alert('Usuario creado');
  toggleFormUsuario();
  configurarFiltroUsuario();
  poblarSelectAsignacion();
}

function crearNuevaTarea() {
  const titulo = document.getElementById('tarea-titulo').value.trim();
  const descripcion = document.getElementById('tarea-descripcion').value.trim();
  const fechaVenc = document.getElementById('tarea-vencimiento').value;
  const asignadoId = parseInt(document.getElementById('tarea-usuario').value || '0', 10);

  if (!titulo) { alert('Ingresa un título'); return; }
  if (!fechaVenc) { alert('Selecciona una fecha de vencimiento'); return; }
  const hoyISO = new Date().toISOString().slice(0,10);
  if (fechaVenc < hoyISO) { alert('La fecha de vencimiento no puede ser anterior a hoy'); return; }

  let usuarioDestino = asignadoId;
  if (!esAdministrador()) usuarioDestino = obtenerUsuarioActual().id;

  const nuevo = {
    id: Math.max(0, ...tareas.map(t => t.id)) + 1,
    titulo, descripcion, estado: 'pendiente',
    fecha_creacion: hoyISO,
    fecha_vencimiento: fechaVenc,
    usuario_id: usuarioDestino
  };
  tareas.push(nuevo);
  guardarTareas(tareas);
  // limpiar
  document.getElementById('tarea-titulo').value = '';
  document.getElementById('tarea-descripcion').value = '';
  document.getElementById('tarea-vencimiento').value = '';
  if (esAdministrador()) document.getElementById('tarea-usuario').value = usuarioDestino;
  actualizarEstadisticas();
  renderizarTareas();
}

document.addEventListener('DOMContentLoaded', () => { inicializarAuth(); });
