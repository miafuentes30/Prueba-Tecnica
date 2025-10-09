// AUTH.JS - Logica de autenticación

let usuarioActual = null;

function inicializarAuth() {
  const usuarioGuardado = localStorage.getItem('usuarioActual');
  if (usuarioGuardado) {
    usuarioActual = JSON.parse(usuarioGuardado);
    mostrarPanelPrincipal();
  } else {
    mostrarPanelLogin();
  }
}

function mostrarPanelLogin() {
  const loginPanel = document.getElementById('login-panel');
  const mainPanel = document.getElementById('main-panel');
  loginPanel.classList.remove('hidden');
  mainPanel.classList.add('hidden');
  renderizarUsuariosLogin();
}

function mostrarPanelPrincipal() {
  const loginPanel = document.getElementById('login-panel');
  const mainPanel = document.getElementById('main-panel');
  loginPanel.classList.add('hidden');
  mainPanel.classList.remove('hidden');
  actualizarInfoUsuario();
}

function renderizarUsuariosLogin() {
  const container = document.getElementById('usuarios-login');
  const usuarios = obtenerUsuarios();
  container.innerHTML = '';
  usuarios.forEach(usuario => {
    const btnUsuario = document.createElement('button');
    btnUsuario.className = 'btn-usuario';
    btnUsuario.onclick = () => iniciarSesion(usuario);
    btnUsuario.innerHTML = `
      <span class="nombre-usuario">${usuario.nombre_usuario}</span>
      ${usuario.rol === 'administrador' ? '<span class="badge-admin">Admin</span>' : ''}
    `;
    container.appendChild(btnUsuario);
  });
}

function iniciarSesion(usuario) {
  usuarioActual = usuario;
  localStorage.setItem('usuarioActual', JSON.stringify(usuario));
  mostrarPanelPrincipal();
  inicializarApp();
}

function cerrarSesion() {
  usuarioActual = null;
  localStorage.removeItem('usuarioActual');
  mostrarPanelLogin();
}

function actualizarInfoUsuario() {
  const nombreUsuarioEl = document.getElementById('nombre-usuario');
  const badgeAdminEl = document.getElementById('badge-admin');
  if (nombreUsuarioEl) nombreUsuarioEl.textContent = usuarioActual.nombre_usuario;
  if (badgeAdminEl) {
    if (usuarioActual.rol === 'administrador') badgeAdminEl.classList.remove('hidden');
    else badgeAdminEl.classList.add('hidden');
  }
}

function esAdministrador() { return usuarioActual && usuarioActual.rol === 'administrador'; }
function obtenerUsuarioActual() { return usuarioActual; }

document.addEventListener('DOMContentLoaded', () => {
  const btnCerrarSesion = document.getElementById('btn-cerrar-sesion');
  if (btnCerrarSesion) btnCerrarSesion.addEventListener('click', cerrarSesion);
});
