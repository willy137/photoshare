const STORAGE_KEY = 'photoshare_events_v1';
const ADMIN_TOKEN_KEY = 'ps_admin_token';
const APPS_SCRIPT_URL = (import.meta.env.VITE_APPS_SCRIPT_URL || '').trim();

export const isBackendConfigured = Boolean(APPS_SCRIPT_URL);

export function getAdminToken() {
  return sessionStorage.getItem(ADMIN_TOKEN_KEY) || '';
}

export function clearAdminToken() {
  sessionStorage.removeItem(ADMIN_TOKEN_KEY);
}

function generateId() {
  const arr = new Uint8Array(6);
  crypto.getRandomValues(arr);
  return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
}

function getLocalEvents() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  } catch {
    return [];
  }
}

function saveLocalEvents(events) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(events));
}

async function parseAppsScriptResponse(res) {
  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(
      `Respuesta inválida de Google Apps Script (HTTP ${res.status}). Verifica que el Web App esté desplegado con acceso "Cualquier persona".`
    );
  }
  if (!res.ok || !data.ok) {
    const err = new Error(data.error || `Error del servidor (HTTP ${res.status})`);
    if (data.code) err.code = data.code;
    throw err;
  }
  return data;
}

async function postAppsScript(payload) {
  const res = await fetch(APPS_SCRIPT_URL, {
    method: 'POST',
    redirect: 'follow',
    // text/plain evita el preflight CORS que Apps Script no soporta
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload),
  });
  return parseAppsScriptResponse(res);
}

export async function adminLogin(password) {
  if (!isBackendConfigured) {
    throw new Error(
      'El inicio de sesión seguro requiere configurar VITE_APPS_SCRIPT_URL en .env y desplegar Apps Script.'
    );
  }
  const data = await postAppsScript({ action: 'adminLogin', password });
  if (!data.adminToken) {
    throw new Error('El servidor no devolvió un token de sesión.');
  }
  sessionStorage.setItem(ADMIN_TOKEN_KEY, data.adminToken);
  return data;
}

export async function adminLogout() {
  const token = getAdminToken();
  clearAdminToken();
  if (isBackendConfigured && token) {
    try {
      await postAppsScript({ action: 'adminLogout', adminToken: token });
    } catch {
      // Ya se limpió la sesión local
    }
  }
}

export async function listEvents() {
  if (isBackendConfigured) {
    const data = await postAppsScript({
      action: 'listEvents',
      adminToken: getAdminToken(),
    });
    return Array.isArray(data.events) ? data.events : [];
  }
  return getLocalEvents();
}

export async function createEvent({ nombre, descripcion }) {
  const nuevo = {
    id: generateId(),
    nombre: nombre.trim(),
    descripcion: (descripcion || '').trim(),
    tokenAcceso: generateId() + generateId(),
    fechaCreacion: new Date().toISOString(),
    estado: true, // activo
  };

  if (isBackendConfigured) {
    const data = await postAppsScript({
      action: 'createEvent',
      adminToken: getAdminToken(),
      ...nuevo,
    });
    if (!data.event || !data.event.carpetaDriveId) {
      throw new Error(
        'El evento se envió, pero Apps Script no devolvió carpetaDriveId. Revisa el despliegue y permisos de Drive.'
      );
    }
    return data.event;
  }

  const events = getLocalEvents();
  events.unshift(nuevo);
  saveLocalEvents(events);
  return nuevo;
}

export async function closeEvent(id) {
  if (isBackendConfigured) {
    return postAppsScript({
      action: 'closeEvent',
      adminToken: getAdminToken(),
      id,
    });
  }
  const events = getLocalEvents().map((ev) =>
    ev.id === id ? { ...ev, estado: false } : ev
  );
  saveLocalEvents(events);
  return events;
}

export async function getEventById(id, token = '') {
  if (isBackendConfigured) {
    const params = new URLSearchParams({
      action: 'getEvent',
      id,
      token,
    });
    const res = await fetch(`${APPS_SCRIPT_URL}?${params.toString()}`, {
      redirect: 'follow',
    });
    const data = await parseAppsScriptResponse(res);
    return data.event || null;
  }
  const events = getLocalEvents();
  return events.find((ev) => ev.id === id) || null;
}

export function buildEventUrl(event) {
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}#/evento/${event.id}?token=${event.tokenAcceso}`;
}