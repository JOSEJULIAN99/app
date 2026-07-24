import { API_BASE } from '../config.js';

// Claves de sesión en localStorage.
const K = {
  token:   'wombo_token',
  usuario: 'wombo_usuario',
  rol:     'wombo_rol',
  id:      'wombo_id',
};

// -------- Login / logout --------
export async function login(usuario, clave) {
  const res = await fetch(`${API_BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ usuario, clave }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.message || 'Login inválido');

  const user  = data.usuario || data.data?.usuario || null;
  const rol   = String(data.rol || data.data?.rol || 'OPERADOR').trim().toUpperCase();
  const id    = data.id || data.data?.id || null;
  const token = data.token || null;

  localStorage.setItem(K.token, token || '');
  localStorage.setItem(K.usuario, user || '');
  localStorage.setItem(K.rol, rol);
  localStorage.setItem(K.id, id || '');

  return { ...data, usuario: user, rol, id, token };
}

export function logout() {
  Object.values(K).forEach((k) => localStorage.removeItem(k));
}

// -------- Sesión --------
export function getToken() {
  return localStorage.getItem(K.token) || null;
}

function isTokenExpired(token) {
  try {
    const [, payload] = token.split('.');
    const json = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')));
    return json.exp && Date.now() >= json.exp * 1000;
  } catch {
    return false; // si no se puede leer, dejamos que el backend decida
  }
}

export function getSession() {
  const usuario = localStorage.getItem(K.usuario) || null;
  const token = getToken();
  if (!usuario || !token || isTokenExpired(token)) {
    if (token && isTokenExpired(token)) logout();
    return { usuario: null, rol: null, id: null, token: null };
  }
  return {
    usuario,
    rol: localStorage.getItem(K.rol) || null,
    id: localStorage.getItem(K.id) || null,
    token,
  };
}

export function authHeaders() {
  const t = getToken();
  return t ? { Authorization: `Bearer ${t}` } : {};
}

// -------- Fetch autenticado --------
// Mismo uso que fetch(url, options), pero añade el token y gestiona el 401
// (sesión expirada -> limpia y manda a /login).
export async function fetchWithUser(url, options = {}) {
  const headers = { ...(options.headers || {}), ...authHeaders() };
  const res = await fetch(url, { ...options, headers });
  if (res.status === 401) {
    logout();
    if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/login')) {
      window.location.assign('/login');
    }
  }
  return res;
}

// Helper GET que devuelve directamente el payload `data` del backend.
export async function apiGet(path) {
  const res = await fetchWithUser(`${API_BASE}${path}`);
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.message || 'Error de red');
  return json.data;
}
