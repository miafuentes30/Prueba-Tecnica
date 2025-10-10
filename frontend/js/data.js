/**
 * Capa de datos (frontend)
 *
 * Descripción: Abstracción de acceso a datos. Permite alternar entre API remota y localStorage, además de utilidades para tareas/usuarios/estadísticas.
 *
 * Autoría: generado con ayuda de ChatGPT (documentación)
 * Fecha: 2025-10-10 21:22
 * 
 * Notas:
 *  - Bandera USE_API para seleccionar modo de persistencia.
 *  - Incluye utilidades: esTareaVencida, formateos y normalizaciones.
 */
// DATA.JS - Gestión de datos (localStorage + API)

// Flag para determinar si usar API o localStorage
const USE_API = true; // Cambiar a false para modo local

// ===== FUNCIONES DE ACCESO A DATOS =====

async function obtenerUsuarios() {
  if (USE_API) {
    try {
      const usuarios = await obtenerUsuariosAPI();
      return normalizarUsuarios(usuarios);
    } catch (error) {
      alert('Error al cargar usuarios desde el servidor');
      return [];
    }
  } else {
    const usuariosGuardados = localStorage.getItem('usuarios');
    if (usuariosGuardados) return JSON.parse(usuariosGuardados);
    localStorage.setItem('usuarios', JSON.stringify(USUARIOS));
    return USUARIOS.slice();
  }
}

async function guardarUsuario(nombre, esAdmin) {
  if (USE_API) {
    try {
      const nuevoUsuario = await crearUsuarioAPI(nombre, esAdmin);
      return {
        id: nuevoUsuario.id,
        nombre_usuario: nuevoUsuario.nombre_usuario,
        rol: nuevoUsuario.rol
      };
    } catch (error) {
      if (error.message === 'usuario_duplicado') {
        throw new Error('El usuario ya existe');
      }
      throw new Error('Error al crear usuario en el servidor');
    }
  } else {
    const usuarios = await obtenerUsuarios();
    if (usuarios.find(u => u.nombre_usuario.toLowerCase() === nombre.toLowerCase())) {
      throw new Error('El usuario ya existe');
    }
    const nuevo = {
      id: Math.max(0, ...usuarios.map(u => u.id)) + 1,
      nombre_usuario: nombre,
      rol: esAdmin ? 'administrador' : 'usuario'
    };
    usuarios.push(nuevo);
    localStorage.setItem('usuarios', JSON.stringify(usuarios));
    return nuevo;
  }
}

async function obtenerTareas(esAdmin, usuarioId) {
  if (USE_API) {
    try {
      return await obtenerTareasAPI(esAdmin, usuarioId);
    } catch (error) {
      alert('Error al cargar tareas desde el servidor');
      return [];
    }
  } else {
    const tareasGuardadas = localStorage.getItem('tareas');
    if (tareasGuardadas) return JSON.parse(tareasGuardadas);
    localStorage.setItem('tareas', JSON.stringify(TAREAS_INICIALES));
    return TAREAS_INICIALES.slice();
  }
}

async function guardarTarea(titulo, descripcion, fechaVencimiento, usuarioId, esAdmin, userId) {
  if (USE_API) {
    try {
      return await crearTareaAPI(titulo, descripcion, fechaVencimiento, usuarioId);
    } catch (error) {
      console.error('Error al crear tarea:', error);
      throw new Error('Error al crear tarea en el servidor: ' + error.message);
    }
  } else {
    const tareas = await obtenerTareas();
    const nuevo = {
      id: Math.max(0, ...tareas.map(t => t.id)) + 1,
      titulo,
      descripcion,
      estado: 'pendiente',
      fecha_creacion: new Date().toISOString().slice(0, 10),
      fecha_vencimiento: fechaVencimiento,
      usuario_id: usuarioId
    };
    tareas.push(nuevo);
    localStorage.setItem('tareas', JSON.stringify(tareas));
    return nuevo;
  }
}

async function actualizarEstadoTarea(tareaId, nuevoEstado) {
  if (USE_API) {
    try {
      await actualizarEstadoTareaAPI(tareaId, nuevoEstado);
      return true;
    } catch (error) {
      alert('Error al actualizar estado de la tarea');
      return false;
    }
  } else {
    const tareas = await obtenerTareas();
    const tarea = tareas.find(t => t.id === tareaId);
    if (tarea) {
      tarea.estado = nuevoEstado;
      localStorage.setItem('tareas', JSON.stringify(tareas));
      return true;
    }
    return false;
  }
}

async function obtenerEstadisticas(esAdminOverride, userIdOverride) {
  if (USE_API) {
    try {
      // Usa los overrides si llegan; si no, usa el usuario logueado
      const user = obtenerUsuarioActual();
      const admin = esAdministrador();
      const esAdmin = typeof esAdminOverride === 'boolean' ? esAdminOverride : admin;
      const userId = typeof userIdOverride === 'number' ? userIdOverride : user.id;

      // Obtener stats del backend
      const stats = await obtenerEstadisticasAPI(esAdmin, userId);
      
      // Obtener tareas para calcular vencidas localmente
      const tareasFiltradas = await obtenerTareas(esAdmin, userId);
      const vencidasCalc = tareasFiltradas.filter(t => 
        t._vencida || esTareaVencida(t.fecha_vencimiento, t.estado)
      ).length;
      
      console.log('DEBUG - Tareas vencidas calculadas:', vencidasCalc);
      console.log('DEBUG - Tareas totales:', tareasFiltradas.length);
      
      // Usar las vencidas calculadas localmente si el backend devuelve 0
      const vencidasFinal = (stats.vencidas && stats.vencidas > 0) ? stats.vencidas : vencidasCalc;

      return {
        pendientes: stats.pendientes ?? 0,
        completadas: stats.completadas ?? 0,
        vencidas: vencidasFinal
      };
    } catch (error) {
      console.error('Error al obtener estadísticas:', error);
      // Fallback: calcular todo localmente
      const user = obtenerUsuarioActual();
      const admin = esAdministrador();
      const esAdmin = typeof esAdminOverride === 'boolean' ? esAdminOverride : admin;
      const userId = typeof userIdOverride === 'number' ? userIdOverride : user.id;

      const all = await obtenerTareas(esAdmin, userId);
      const pendientes = all.filter(t => t.estado === 'pendiente' && !(t._vencida || esTareaVencida(t.fecha_vencimiento, t.estado))).length;
      const completadas = all.filter(t => t.estado === 'completada').length;
      const vencidas = all.filter(t => t._vencida || esTareaVencida(t.fecha_vencimiento, t.estado)).length;
      
      return { pendientes, completadas, vencidas };
    }
  } else {
    // Modo local
    const user = obtenerUsuarioActual();
    const admin = esAdministrador();
    const esAdmin = typeof esAdminOverride === 'boolean' ? esAdminOverride : admin;
    const userId = typeof userIdOverride === 'number' ? userIdOverride : user.id;

    const all = await obtenerTareas(esAdmin, userId);
    const pendientes = all.filter(t => t.estado === 'pendiente' && !esTareaVencida(t.fecha_vencimiento, t.estado)).length;
    const completadas = all.filter(t => t.estado === 'completada').length;
    const vencidas = all.filter(t => esTareaVencida(t.fecha_vencimiento, t.estado)).length;
    return { pendientes, completadas, vencidas };
  }
}


// ===== UTILIDADES =====

function obtenerUsuarioPorId(usuarios, id) {
  return usuarios.find(u => u.id === id);
}

function esTareaVencida(fechaVencimiento, estado) {
  if (estado === 'completada') return false;
  if (!fechaVencimiento) return false;
  
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  
  // Asegurarnos de que la fecha de vencimiento sea un objeto Date válido
  let venc;
  try {
    venc = new Date(fechaVencimiento);
    if (isNaN(venc.getTime())) return false; // Fecha inválida
    venc.setHours(0, 0, 0, 0);
  } catch (e) {
    console.error('Error al parsear fecha:', fechaVencimiento, e);
    return false;
  }
  
  const resultado = venc < hoy;
  console.log('DEBUG - esTareaVencida:', { 
    fechaVencimiento, 
    hoy: hoy.toISOString(), 
    venc: venc.toISOString(), 
    resultado 
  });
  
  return resultado;
}

function formatearFecha(fecha) {
  const date = new Date(fecha);
  return date.toLocaleDateString('es-GT', { year: 'numeric', month: 'long', day: 'numeric' });
}

// Reset de datos (solo para modo local)
function resetDemo() {
  if (USE_API) {
    alert('El modo API no soporta reset. Usa los datos de la base de datos.');
    return;
  }
  localStorage.removeItem('tareas');
  localStorage.removeItem('usuarios');
  localStorage.removeItem('usuarioActual');
  obtenerUsuarios();
  obtenerTareas();
}