const STORAGE_KEY = 'photoshare_events_v1';
const APPS_SCRIPT_URL = (import.meta.env.VITE_APPS_SCRIPT_URL || '').trim();

export const isBackendConfigured = Boolean(APPS_SCRIPT_URL);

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
    throw new Error(data.error || `Error del servidor (HTTP ${res.status})`);
  }
  return data;
}

export async function listEvents() {
  if (isBackendConfigured) {
    const res = await fetch(`${APPS_SCRIPT_URL}?action=listEvents`, {
      redirect: 'follow',
    });
    const data = await parseAppsScriptResponse(res);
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
    const res = await fetch(APPS_SCRIPT_URL, {
      method: 'POST',
      redirect: 'follow',
      // text/plain evita el preflight CORS que Apps Script no soporta
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'createEvent', ...nuevo }),
    });
    const data = await parseAppsScriptResponse(res);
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
    const res = await fetch(APPS_SCRIPT_URL, {
      method: 'POST',
      redirect: 'follow',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'closeEvent', id }),
    });
    return parseAppsScriptResponse(res);
  }
  const events = getLocalEvents().map((ev) =>
    ev.id === id ? { ...ev, estado: false } : ev
  );
  saveLocalEvents(events);
  return events;
}

export async function getEventById(id) {
  const events = await listEvents();
  return events.find((ev) => ev.id === id) || null;
}

export function buildEventUrl(event) {
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}#/evento/${event.id}?token=${event.tokenAcceso}`;
}