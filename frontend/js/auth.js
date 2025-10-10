/**
 * Autenticación simulada (frontend)
 *
 * Descripción: Gestiona la sesión local (usuario seleccionado), el flujo de login y muestra/oculta pantallas.
 *
 * Autoría: generado con ayuda de ChatGPT (documentación)
 * Fecha: 2025-10-10 21:22
 * 
 * Notas:
 *  - ALWAYS_SHOW_LOGIN fuerza panel de inicio de sesión.
 *  - Exhibe insignia 'Admin' y persiste en localStorage el usuario elegido.
 */
let usuarioActual = null;
const ALWAYS_SHOW_LOGIN = true;


// Decide si mostrar login o la app principal; controla sesión local
async function inicializarAuth() {
  const usuarioGuardado = localStorage.getItem('usuarioActual');

  if (ALWAYS_SHOW_LOGIN) {
    // Ignora cualquier sesión previa
    localStorage.removeItem('usuarioActual');
    await mostrarPanelLogin();
    return;
  }

  if (usuarioGuardado) {
    usuarioActual = JSON.parse(usuarioGuardado);
    mostrarPanelPrincipal();
    await inicializarApp();
  } else {
    await mostrarPanelLogin();
  }
}


async function mostrarPanelLogin() {
  const loginPanel = document.getElementById('login-panel');
  const mainPanel = document.getElementById('main-panel');
  loginPanel.classList.remove('hidden');
  mainPanel.classList.add('hidden');
  await renderizarUsuariosLogin();
}

function mostrarPanelPrincipal() {
  const loginPanel = document.getElementById('login-panel');
  const mainPanel = document.getElementById('main-panel');
  loginPanel.classList.add('hidden');
  mainPanel.classList.remove('hidden');
  actualizarInfoUsuario();
}

// Carga usuarios del backend y los muestra como botones de inicio de sesión
async function renderizarUsuariosLogin() {
  const container = document.getElementById('usuarios-login');
  container.innerHTML = '<p style="text-align:center; color:var(--muted);">Cargando usuarios...</p>';
  
  try {
    const usuarios = await obtenerUsuarios();
    container.innerHTML = '';
    
    if (usuarios.length === 0) {
      container.innerHTML = '<p style="text-align:center; color:var(--muted);">No hay usuarios disponibles</p>';
      return;
    }
    
    // Ordenar: admins primero, luego usuarios normales
    const usuariosOrdenados = usuarios.sort((a, b) => {
      if (a.rol === 'administrador' && b.rol !== 'administrador') return -1;
      if (a.rol !== 'administrador' && b.rol === 'administrador') return 1;
      return a.nombre_usuario.localeCompare(b.nombre_usuario);
    });
    
    usuariosOrdenados.forEach(usuario => {
      const btnUsuario = document.createElement('button');
      btnUsuario.className = 'btn-usuario';
      btnUsuario.onclick = () => iniciarSesion(usuario);
      btnUsuario.innerHTML = `
        <span class="nombre-usuario">${usuario.nombre_usuario}</span>
        ${usuario.rol === 'administrador' ? '<span class="badge-admin">Admin</span>' : ''}
      `;
      container.appendChild(btnUsuario);
    });
  } catch (error) {
    console.error('Error al cargar usuarios:', error);
    container.innerHTML = '<p style="text-align:center; color:var(--danger);">Error al cargar usuarios. Por favor, verifica que el servidor esté ejecutándose.</p>';
  }
}

async // Persiste el usuario elegido y arranca la aplicación
function iniciarSesion(usuario) {
  usuarioActual = usuario;
  localStorage.setItem('usuarioActual', JSON.stringify(usuario));
  mostrarPanelPrincipal();
  await inicializarApp();
}

// Limpia la sesión y recarga la página
function cerrarSesion() {
  usuarioActual = null;
  localStorage.removeItem('usuarioActual');
  location.reload(); // Recargar para limpiar estado
}

function actualizarInfoUsuario() {
  const nombreUsuarioEl = document.getElementById('nombre-usuario');
  const badgeAdminEl = document.getElementById('badge-admin');
  
  if (nombreUsuarioEl) nombreUsuarioEl.textContent = usuarioActual.nombre_usuario;
  if (badgeAdminEl) {
    if (usuarioActual.rol === 'administrador') {
      badgeAdminEl.classList.remove('hidden');
    } else {
      badgeAdminEl.classList.add('hidden');
    }
  }
}

function esAdministrador() {
  return usuarioActual && usuarioActual.rol === 'administrador';
}

function obtenerUsuarioActual() {
  return usuarioActual;
}

document.addEventListener('DOMContentLoaded', () => {
  inicializarAuth();
});