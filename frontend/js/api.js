// API.JS - Configuración y funciones para comunicarse con el backend

const API_URL = 'http://localhost:3000/api';

// Helper para manejar errores de fetch
async function handleResponse(response) {
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Error desconocido' }));
    throw new Error(error.error || `HTTP error! status: ${response.status}`);
  }
  return response.json();
}

// ===== USUARIOS =====

async function obtenerUsuariosAPI() {
  try {
    const response = await fetch(`${API_URL}/users`);
    return await handleResponse(response);
  } catch (error) {
    console.error('Error al obtener usuarios:', error);
    throw error;
  }
}

async function crearUsuarioAPI(nombre, admin) {
  try {
    const response = await fetch(`${API_URL}/users`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nombre, admin })
    });
    return await handleResponse(response);
  } catch (error) {
    console.error('Error al crear usuario:', error);
    throw error;
  }
}

// ===== TAREAS =====

async function obtenerTareasAPI(esAdmin, usuarioId) {
  try {
    const params = new URLSearchParams({
      admin: esAdmin ? 'Y' : 'N',
      userId: usuarioId.toString()
    });
    const response = await fetch(`${API_URL}/tasks?${params}`);
    const tareas = await handleResponse(response);
    
    return tareas.map(t => {
      let descripcion = t.DESCRIPCION ?? t.descripcion ?? '';
      
      // Manejar diferentes tipos de objetos
      if (descripcion && typeof descripcion === 'object') {
        // Caso 1: Oracle CLOB o similar - puede tener propiedades específicas
        if (descripcion._bytes) {
          // Si es un buffer, convertirlo a string
          descripcion = Buffer.from(descripcion._bytes).toString('utf8');
        } 
        // Caso 2: Objeto con propiedad 'text' o 'data'
        else if (descripcion.text) {
          descripcion = descripcion.text;
        } else if (descripcion.data) {
          descripcion = descripcion.data;
        }
        // Caso 3: Buscar cualquier propiedad string válida
        else {
          const stringProps = Object.values(descripcion).filter(
            val => val && typeof val === 'string' && val !== '[object Object]'
          );
          descripcion = stringProps.length > 0 ? stringProps[0] : '';
        }
        
        // Si después de todo sigue siendo [object Object], lo dejamos vacío
        if (descripcion.toString().includes('[object Object]')) {
          descripcion = '';
        }
      }
      
      descripcion = String(descripcion || '').trim();
      
      console.log('DEBUG - Tarea procesada:', {
        titulo: t.TITULO,
        descripcionFinal: descripcion
      });

      return {
        id: t.ID,
        titulo: t.TITULO,
        descripcion: descripcion,
        estado: String(t.ESTADO || '').toLowerCase(),
        fecha_creacion: formatearFechaISO(t.FECHA_CREACION),
        fecha_vencimiento: formatearFechaISO(t.FECHA_VENCIMIENTO),
        usuario_id: t.USUARIO_ID,
        usuario_asignado: t.USUARIO_ASIGNADO
      };
    });
  } catch (error) {
    console.error('Error al obtener tareas:', error);
    throw error;
  }
}



// CORREGIR en api.js - función crearTareaAPI
async function crearTareaAPI(titulo, descripcion, fechaVencimiento, usuarioId) {
  try {
    const response = await fetch(`${API_URL}/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        titulo,
        descripcion,
        fecha_vencimiento: fechaVencimiento,
        usuario_id: usuarioId,
        estado: 'pendiente', // Agregar estado por defecto
        fecha_creacion: new Date().toISOString().slice(0, 10) // Agregar fecha creación
      })
    });
    return await handleResponse(response);
  } catch (error) {
    console.error('Error al crear tarea:', error);
    throw error;
  }
}

async function actualizarEstadoTareaAPI(tareaId, nuevoEstado) {
  try {
    const response = await fetch(`${API_URL}/tasks/${tareaId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ estado: nuevoEstado })
    });
    return await handleResponse(response);
  } catch (error) {
    console.error('Error al actualizar estado de tarea:', error);
    throw error;
  }
}

// ===== ESTADÍSTICAS =====

// CORREGIR en api.js - función obtenerEstadisticasAPI
async function obtenerEstadisticasAPI(esAdmin, usuarioId) {
  try {
    const params = new URLSearchParams({
      admin: esAdmin ? 'Y' : 'N',
      userId: usuarioId.toString()
    });
    const response = await fetch(`${API_URL}/stats?${params}`);
    const data = await handleResponse(response);
    
    // Procesar la respuesta del backend
    let pendientes = 0;
    let completadas = 0;
    let vencidas = data.vencidas || 0;
    
    if (data.porEstado && Array.isArray(data.porEstado)) {
      data.porEstado.forEach(item => {
        if (item.ESTADO === 'pendiente' || item.estado === 'pendiente') {
          pendientes = item.CANTIDAD || item.cantidad || 0;
        } else if (item.ESTADO === 'completada' || item.estado === 'completada') {
          completadas = item.CANTIDAD || item.cantidad || 0;
        }
      });
    }
    
    return { pendientes, completadas, vencidas };
  } catch (error) {
    console.error('Error al obtener estadísticas:', error);
    throw error;
  }
}

async function eliminarTareaAPI(id, { admin, userId }) {
  const params = new URLSearchParams({
    admin: admin ? 'Y' : 'N',
    userId: String(userId || 0),
  }).toString();

  const resp = await fetch(`${API_URL}/tasks/${id}?${params}`, { // <-- API_URL
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
  });
  if (!resp.ok) {
    const body = await resp.json().catch(() => ({}));
    throw new Error(body.error || 'delete_fail');
  }
  return true;
}



// ===== UTILIDADES =====

function formatearFechaISO(fecha) {
  if (!fecha) return '';
  const d = new Date(fecha);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function normalizarUsuarios(usuarios) {
  return usuarios.map(u => ({
    id: u.ID || u.id,
    nombre_usuario: u.NOMBRE_USUARIO || u.nombre_usuario,
    rol: (u.ROL || u.rol).toLowerCase(),
    fecha_creacion: u.FECHA_CREACION || u.fecha_creacion
  }));
}