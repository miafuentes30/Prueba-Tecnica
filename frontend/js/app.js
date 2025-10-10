/**
 * Lógica de UI (frontend)
 *
 * Descripción: Controla el estado de la interfaz: carga inicial, filtros (usuario/estado), render de tareas, toasts de bienvenida y estadísticas.
 *
 * Autoría: generado con ayuda de ChatGPT (documentación)
 * Fecha: 2025-10-10 21:22
 * 
 * Notas:
 *  - Funciones clave: inicializarApp, configurarEventListeners, actualizarEstadisticas, renderizarTareas, crearElementoTarea.
 *  - Incluye UX como mensajes de bienvenida y estados vacíos personalizados.
 */
// APP.JS - Lógica Principal con soporte para API

let tareas = [];
let usuarios = [];
let filtroUsuarioActual = 'todos';
let filtroEstadoActual = 'todos'; 

// Orquesta la carga inicial de datos y UI
async function inicializarApp() {
  try {
    // Mostrar mensaje de bienvenida
    mostrarMensajeBienvenida();
    
    await cargarDatos();
    configurarEventListeners();
    await configurarFiltroUsuario();
    await poblarSelectAsignacion();
    await actualizarEstadisticas();
    await renderizarTareas();
  } catch (error) {
    console.error('Error al inicializar la aplicación:', error);
    alert('Error al cargar la aplicación. Por favor, recarga la página.');
  }
}

function mostrarMensajeBienvenida() {
  const usuario = obtenerUsuarioActual();
  if (!usuario) return;
  
  const mensajes = [
    '¡Bienvenido de vuelta! ✨',
    '¡Hola! Listo para ser productivo :3 ✨',
    '¡Excelente día para completar tareas! ✨',
    '¡Vamos a ser productivos hoy! ✨'
  ];
  
  const mensaje = mensajes[Math.floor(Math.random() * mensajes.length)];
  
  // Crear toast
  const toast = document.createElement('div');
  toast.className = 'welcome-toast';
  toast.innerHTML = `
    <div class="toast-icon">👋</div>
    <div class="toast-content">
      <strong>${mensaje}</strong>
      <p>${usuario.nombre_usuario}</p>
    </div>
  `;
  
  document.body.appendChild(toast);
  
  setTimeout(() => {
    toast.classList.add('show');
  }, 300);
  
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

async function cargarDatos() {
  const usuarioActual = obtenerUsuarioActual();
  const esAdmin = esAdministrador();
  
  [usuarios, tareas] = await Promise.all([
    obtenerUsuarios(),
    obtenerTareas(esAdmin, usuarioActual.id)
  ]);
}

// Registra todos los eventos de la interfaz (clicks, cambios, etc.)
function configurarEventListeners() {
  const btnCerrarSesion = document.getElementById('btn-cerrar-sesion');
  if (btnCerrarSesion) btnCerrarSesion.addEventListener('click', cerrarSesion);

  const filtroUsuario = document.getElementById('filtro-usuario');
  if (filtroUsuario) {
    filtroUsuario.addEventListener('change', async (e) => {
      filtroUsuarioActual = e.target.value;
      await renderizarTareas();
      await actualizarEstadisticas();
    });
  }

  // Event listeners para las tarjetas de estadísticas
  const statPendientes = document.querySelector('.stat-card.pendientes');
  const statCompletadas = document.querySelector('.stat-card.completadas');
  const statVencidas = document.querySelector('.stat-card.vencidas');

  if (statPendientes) {
    statPendientes.addEventListener('click', () => {
      toggleFiltroEstado('pendiente');
    });
  }

  if (statCompletadas) {
    statCompletadas.addEventListener('click', () => {
      toggleFiltroEstado('completada');
    });
  }

  if (statVencidas) {
    statVencidas.addEventListener('click', () => {
      toggleFiltroEstado('vencida');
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
  if (btnRestaurarDemo) btnRestaurarDemo.addEventListener('click', async () => {
    if (confirm('¿Recargar todos los datos desde el servidor?')) {
      await recargarDatos();
    }
  });
}

// Nueva función para toggle de filtro de estado
async function toggleFiltroEstado(estado) {
  // Quitar clase active de todas las cards
  document.querySelectorAll('.stat-card').forEach(card => {
    card.classList.remove('active');
  });

  // Si se clickea el mismo estado, resetear
  if (filtroEstadoActual === estado) {
    filtroEstadoActual = 'todos';
  } else {
    filtroEstadoActual = estado;
    // Agregar clase active a la card clickeada
    const activeCard = document.querySelector(`.stat-card.${
      estado === 'pendiente' ? 'pendientes' : 
      estado === 'completada' ? 'completadas' : 
      'vencidas'
    }`);
    if (activeCard) activeCard.classList.add('active');
  }

  await renderizarTareas();
}

async function recargarDatos() {
  try {
    await cargarDatos();
    await actualizarEstadisticas();
    await renderizarTareas();
    alert('Datos recargados correctamente');
  } catch (error) {
    console.error('Error al recargar datos:', error);
    alert('Error al recargar datos');
  }
}

async function configurarFiltroUsuario() {
  const filtroUsuario = document.getElementById('filtro-usuario');
  const btnNuevoUsuario = document.getElementById('btn-nuevo-usuario');
  filtroUsuario.innerHTML = '';

  const optionTodos = document.createElement('option');
  optionTodos.value = 'todos';
  optionTodos.textContent = esAdministrador() ? 'Todos los usuarios' : 'Mis tareas';
  filtroUsuario.appendChild(optionTodos);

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

async function poblarSelectAsignacion() {
  const select = document.getElementById('tarea-usuario');
  if (!select) return;
  
  select.innerHTML = '';
  usuarios.forEach(u => {
    const opt = document.createElement('option');
    opt.value = u.id;
    opt.textContent = u.nombre_usuario;
    select.appendChild(opt);
  });

  if (!esAdministrador()) {
    select.value = obtenerUsuarioActual().id;
    select.disabled = true;
  } else {
    select.disabled = false;
  }
}

// Calcula y pinta los indicadores de estado en la cabecera
async function actualizarEstadisticas() {
  try {
    const user = obtenerUsuarioActual();
    const admin = esAdministrador();

    // Si eres admin y seleccionas un usuario específico, calculamos stats de ese usuario.
    // Si eres admin y dejas "todos", pedimos stats globales.
    // Si no eres admin, siempre tus stats personales.
    const esAdminParam = admin && filtroUsuarioActual === 'todos';
    const userIdParam = admin && filtroUsuarioActual !== 'todos'
      ? parseInt(filtroUsuarioActual, 10)
      : user.id;

    const stats = await obtenerEstadisticas(esAdminParam, userIdParam);

    document.getElementById('stat-pendientes').textContent = stats.pendientes ?? 0;
    document.getElementById('stat-completadas').textContent = stats.completadas ?? 0;
    document.getElementById('stat-vencidas').textContent = stats.vencidas ?? 0;
  } catch (error) {
    console.error('Error al actualizar estadísticas:', error);
    document.getElementById('stat-pendientes').textContent = '0';
    document.getElementById('stat-completadas').textContent = '0';
    document.getElementById('stat-vencidas').textContent = '0';
  }
}

function obtenerTareasFiltradas() {
  return tareas.filter(tarea => {
    // Filtro por usuario
    let pasaFiltroUsuario = false;
    if (esAdministrador() && filtroUsuarioActual === 'todos') {
      pasaFiltroUsuario = true;
    } else if (filtroUsuarioActual === 'todos') {
      pasaFiltroUsuario = tarea.usuario_id === obtenerUsuarioActual().id;
    } else {
      pasaFiltroUsuario = tarea.usuario_id === parseInt(filtroUsuarioActual);
    }

    // Filtro por estado 
    let pasaFiltroEstado = false;
    const estaVencida = tarea._vencida || esTareaVencida(tarea.fecha_vencimiento, tarea.estado);
    
    if (filtroEstadoActual === 'todos') {
      pasaFiltroEstado = true;
    } else if (filtroEstadoActual === 'pendiente') {
      pasaFiltroEstado = tarea.estado === 'pendiente'; 
    } else if (filtroEstadoActual === 'completada') {
      pasaFiltroEstado = tarea.estado === 'completada';
    } else if (filtroEstadoActual === 'vencida') {
      pasaFiltroEstado = estaVencida;
    }

    return pasaFiltroUsuario && pasaFiltroEstado;
  }).sort((a, b) => {
    const fechaA = new Date(a.fecha_vencimiento);
    const fechaB = new Date(b.fecha_vencimiento);
    return fechaA - fechaB;
  });
}

async function renderizarTareas() {
  const container = document.getElementById('tareas-container');
  const tareasFiltradas = obtenerTareasFiltradas();
  
  if (tareasFiltradas.length === 0) {
    let mensaje = 'No hay tareas para mostrar';
    
    if (filtroEstadoActual === 'pendiente') {
      mensaje = 'No hay tareas pendientes';
    } else if (filtroEstadoActual === 'completada') {
      mensaje = 'No hay tareas completadas';
    } else if (filtroEstadoActual === 'vencida') {
      mensaje = '¡Genial! No hay tareas vencidas';
    }
    
    container.innerHTML = `<div class="empty-state">
      <p>${mensaje}</p>
      ${filtroEstadoActual !== 'todos' ? '<p class="empty-hint">Haz clic en las estadísticas para ver todas las tareas</p>' : ''}
    </div>`;
    return;
  }
  
  container.innerHTML = '';
  tareasFiltradas.forEach(t => container.appendChild(crearElementoTarea(t)));
}

// Construye el DOM de cada tarea (título, descripción, metadatos)
function crearElementoTarea(tarea) {
  // Estado y usuario
  const vencida = tarea._vencida || esTareaVencida(tarea.fecha_vencimiento, tarea.estado);
  const completada = (tarea.estado === 'completada');
  const usuario = obtenerUsuarioPorId(usuarios, tarea.usuario_id);


  // Normalizar descripción
  let descripcion = tarea.descripcion ?? '';
  if (descripcion && typeof descripcion !== 'string') {
    descripcion = descripcion.toString ? descripcion.toString() : JSON.stringify(descripcion);
  }
  descripcion = (descripcion || '').trim();

  // Contenedor principal
  const div = document.createElement('div');
  let claseEstado = 'tarea-item';
  if (vencida) claseEstado += ' tarea-vencida';
  if (completada) claseEstado += ' tarea-completada';
  div.className = claseEstado;

  // Markup principal
  div.innerHTML = `
    <div class="tarea-checkbox">
      <input type="checkbox" ${completada ? 'checked' : ''} onchange="toggleEstadoTareaHandler(${tarea.id})">
    </div>

    <div class="tarea-content">
      <h3 class="tarea-titulo ${completada ? 'tachado' : ''}">${tarea.titulo}</h3>
      ${descripcion ? `<p class="tarea-descripcion">${descripcion}</p>` : ''}

      <div class="tarea-meta">
        <span class="meta-item">
          <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round"
              d="M17 20c0-2.761-3.134-5-7-5s-7 2.239-7 5M12 12a5 5 0 100-10 5 5 0 000 10z"/>
          </svg>
          ${usuario ? usuario.nombre_usuario : 'Sin asignar'}
        </span>

        <span class="meta-item ${vencida ? 'texto-rojo' : ''}">
          <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round"
              d="M8 7V3m8 4V3M3 9h18M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/>
          </svg>
          ${formatearFecha(tarea.fecha_vencimiento)} ${vencida ? ' - ¡VENCIDA!' : ''}
        </span>

        <span class="badge ${completada ? 'badge-completada' : 'badge-pendiente'}">
          ${tarea.estado}
        </span>
      </div>
    </div>
  `;

  // Botón eliminar (solo admin o dueño)
  const puedeBorrar = esAdministrador() || (obtenerUsuarioActual()?.id === tarea.usuario_id);
  if (puedeBorrar) {
    const btnDelete = document.createElement('button');
    btnDelete.className = 'btn-icon btn-delete';
    btnDelete.setAttribute('title', 'Eliminar tarea');
    btnDelete.innerHTML = `
      <svg viewBox="0 0 24 24" class="icon">
        <path d="M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2m1 0v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6h12zM10 11v6m4-6v6"
              stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
    `;
    btnDelete.onclick = () => eliminarTareaHandler(tarea.id);
    div.querySelector('.tarea-content')?.appendChild(btnDelete);
  }

  return div;
}

async function eliminarTareaHandler(id) {
  if (!confirm('¿Eliminar esta tarea? Esta acción no se puede deshacer.')) return;

  try {
    // Encontrar el elemento DOM y agregar animación de salida
    const tareaElements = document.querySelectorAll('.tarea-item');
    let tareaElement = null;
    
    for (const el of tareaElements) {
      const checkbox = el.querySelector('input[type="checkbox"]');
      if (checkbox && checkbox.getAttribute('onchange').includes(`${id})`)) {
        tareaElement = el;
        break;
      }
    }
    
    if (tareaElement) {
      tareaElement.style.animation = 'slideOutRight 0.3s ease forwards';
      await new Promise(resolve => setTimeout(resolve, 300));
    }

    await eliminarTareaAPI(id, {
      admin: esAdministrador(),
      userId: obtenerUsuarioActual()?.id,
    });

    // Recargar datos + UI
    await recargarDatos();
    await actualizarEstadisticas();
    await renderizarTareas();
  } catch (e) {
    console.error(e);
    alert('No se pudo eliminar la tarea (puede que no tengas permiso).');
  }
}

async function toggleEstadoTareaHandler(tareaId) {
  try {
    const tarea = tareas.find(t => t.id === tareaId);
    if (!tarea) return;
    
    const nuevoEstado = tarea.estado === 'pendiente' ? 'completada' : 'pendiente';
    const success = await actualizarEstadoTarea(tareaId, nuevoEstado);
    
    if (success) {
      tarea.estado = nuevoEstado;
      
      // Efecto de celebración si se completó
      if (nuevoEstado === 'completada') {
        crearEfectoCelebracion();
      }
      
      await actualizarEstadisticas();
      await renderizarTareas();
    }
  } catch (error) {
    console.error('Error al cambiar estado:', error);
    alert('Error al actualizar la tarea');
  }
}

// Función para crear efecto de celebración
function crearEfectoCelebracion() {
  const emojis = ['✨', '✨', '🌟', '⭐', '💫', '🎊'];
  const container = document.getElementById('tareas-container');
  
  for (let i = 0; i < 15; i++) {
    const particle = document.createElement('div');
    particle.className = 'celebration-particle';
    particle.textContent = emojis[Math.floor(Math.random() * emojis.length)];
    particle.style.left = Math.random() * 100 + '%';
    particle.style.animationDelay = Math.random() * 0.3 + 's';
    particle.style.fontSize = (Math.random() * 1.5 + 1) + 'rem';
    
    container.appendChild(particle);
    
    setTimeout(() => particle.remove(), 2000);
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

async function crearNuevoUsuario() {
  if (!esAdministrador()) {
    alert('Solo admins pueden crear usuarios');
    return;
  }

  const nombre = document.getElementById('nuevo-usuario-nombre').value.trim();
  const esAdmin = document.getElementById('nuevo-usuario-admin').checked;

  if (!nombre) {
    alert('Ingresa un nombre de usuario');
    return;
  }

  try {
    const nuevoUsuario = await guardarUsuario(nombre, esAdmin);
    usuarios.push(nuevoUsuario);
    alert('Usuario creado exitosamente');
    toggleFormUsuario();
    await configurarFiltroUsuario();
    await poblarSelectAsignacion();
  } catch (error) {
    alert(error.message);
  }
}

// app.js
async function crearNuevaTarea() {
  const titulo = document.getElementById('tarea-titulo').value.trim();
  const descripcion = document.getElementById('tarea-descripcion').value.trim();
  const fechaVenc = document.getElementById('tarea-vencimiento').value;
  const rawAsignado = document.getElementById('tarea-usuario').value;

  const asignadoId = rawAsignado ? parseInt(rawAsignado, 10) : NaN;

  if (!titulo) return alert('Ingresa un título');
  if (!fechaVenc) return alert('Selecciona una fecha de vencimiento');

  // Normaliza la fecha a YYYY-MM-DD por si viene como dd/mm/yyyy
  const fechaISO = fechaVenc.includes('/')
    ? fechaVenc.replace(/(\d{2})\/(\d{2})\/(\d{4})/, '$3-$2-$1')
    : fechaVenc;

  const hoyISO = new Date().toISOString().slice(0, 10);
  if (fechaISO < hoyISO) return alert('La fecha de vencimiento no puede ser anterior a hoy');

  let usuarioDestino;
  if (esAdministrador()) {
    if (!Number.isFinite(asignadoId) || asignadoId <= 0)
      return alert('Selecciona a quién asignar la tarea');
    usuarioDestino = asignadoId;
  } else {
    usuarioDestino = obtenerUsuarioActual().id;
  }

  try {
    const nuevaTarea = await guardarTarea(titulo, descripcion, fechaISO, usuarioDestino);
    await cargarDatos();
    // ... (limpieza UI igual que ya tienes)
    await actualizarEstadisticas();
    await renderizarTareas();
    alert('Tarea creada exitosamente');
  } catch (error) {
    alert(error.message);
  }
}
