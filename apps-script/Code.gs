/**
 * PhotoShare - Backend Google Apps Script
 * Desplegar como Aplicación web:
 *   Ejecutar como: Yo (propietario)
 *   Quién tiene acceso: Cualquier persona (anónimo)
 */

const ADMIN_HASH_ITERATIONS = 1000;
const ADMIN_SESSION_TTL_SECONDS = 7200; // 2 horas
const ADMIN_MAX_FAILED_ATTEMPTS = 5;
const ADMIN_LOCKOUT_SECONDS = 600; // 10 minutos

function doGet(e) {
  try {
    const action = (e && e.parameter && e.parameter.action) || '';
    if (action === 'getEvent') {
      const id = (e.parameter && e.parameter.id) || '';
      const token = (e.parameter && e.parameter.token) || '';
      return jsonResponse(obtenerEventoPublico_(id, token));
    }
    return jsonResponse({ ok: true, mensaje: 'PhotoShare API activa' });
  } catch (err) {
    return jsonResponse({ ok: false, error: err.message });
  }
}

function doPost(e) {
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const action = body.action || '';

    if (action === 'adminLogin') return jsonResponse(iniciarSesionAdmin_(body.password));
    if (action === 'adminLogout') return jsonResponse(cerrarSesionAdmin_(body.adminToken));
    if (action === 'uploadPhotos') return jsonResponse(subirFotografias(body));

    // Endpoints exclusivos de administración (protegidos con sesión en backend)
    if (action === 'listEvents') {
      requireAdminSession_(body.adminToken);
      return jsonResponse({ ok: true, events: listarEventos() });
    }
    if (action === 'createEvent') {
      requireAdminSession_(body.adminToken);
      return jsonResponse(crearEvento(body));
    }
    if (action === 'closeEvent') {
      requireAdminSession_(body.adminToken);
      return jsonResponse(cerrarEvento(body.id));
    }
    if (action === 'status') {
      requireAdminSession_(body.adminToken);
      return jsonResponse(obtenerEstado_());
    }

    return jsonResponse({ ok: false, error: 'Acción no reconocida' });
  } catch (err) {
    return jsonResponse({
      ok: false,
      error: err.message || 'Error interno',
      ...(err.code ? { code: err.code } : {}),
    });
  }
}

/* ===================== AUTENTICACIÓN ADMIN (BACKEND) ===================== */

/**
 * Ejecuta esta función UNA VEZ desde el editor de Apps Script
 * para guardar el hash SHA-256 con salt de tu contraseña de administrador.
 * IMPORTANTE: después de ejecutarla, borra la contraseña del código.
 */
function configurarPasswordAdmin() {
  const nuevaPassword = 'CAMBIA_ESTA_CONTRASENA'; // <--- Cámbiala antes de ejecutar (mín. 8 caracteres)
  if (!nuevaPassword || nuevaPassword === 'CAMBIA_ESTA_CONTRASENA' || nuevaPassword.length < 8) {
    throw new Error('Define una contraseña segura de al menos 8 caracteres antes de ejecutar configurarPasswordAdmin().');
  }

  const salt = Utilities.getUuid().replace(/-/g, '');
  const hash = hashPassword_(nuevaPassword, salt);
  const props = PropertiesService.getScriptProperties();
  props.setProperty('ADMIN_SALT', salt);
  props.setProperty('ADMIN_PASSWORD_HASH', hash);

  Logger.log('Contraseña de administrador guardada como hash SHA-256 con salt.');
  Logger.log('Por seguridad, borra ahora el texto de nuevaPassword y guarda el script.');
}

function bytesToHex_(bytes) {
  return bytes
    .map((b) => ('0' + (b & 0xff).toString(16)).slice(-2))
    .join('');
}

function hashPassword_(password, salt) {
  let digest = String(salt) + ':' + String(password);
  for (let i = 0; i < ADMIN_HASH_ITERATIONS; i++) {
    digest = bytesToHex_(
      Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, digest, Utilities.Charset.UTF_8)
    );
  }
  return digest;
}

function timingSafeEqual_(a, b) {
  const strA = String(a || '');
  const strB = String(b || '');
  if (strA.length !== strB.length) return false;
  let diff = 0;
  for (let i = 0; i < strA.length; i++) {
    diff |= strA.charCodeAt(i) ^ strB.charCodeAt(i);
  }
  return diff === 0;
}

function iniciarSesionAdmin_(password) {
  const cache = CacheService.getScriptCache();
  const attemptsKey = 'admin_failed_attempts';
  const failed = Number(cache.get(attemptsKey) || '0');

  if (failed >= ADMIN_MAX_FAILED_ATTEMPTS) {
    return {
      ok: false,
      code: 'LOCKED',
      error: 'Demasiados intentos fallidos. Espera 10 minutos e intenta nuevamente.',
    };
  }

  const props = PropertiesService.getScriptProperties();
  const salt = props.getProperty('ADMIN_SALT');
  const storedHash = props.getProperty('ADMIN_PASSWORD_HASH');

  if (!salt || !storedHash) {
    return {
      ok: false,
      error: 'Contraseña de admin no configurada. Ejecuta configurarPasswordAdmin() en el editor de Apps Script.',
    };
  }

  const candidateHash = hashPassword_(String(password || ''), salt);
  if (!timingSafeEqual_(candidateHash, storedHash)) {
    cache.put(attemptsKey, String(failed + 1), ADMIN_LOCKOUT_SECONDS);
    return {
      ok: false,
      error: 'Contraseña incorrecta',
    };
  }

  cache.remove(attemptsKey);
  const adminToken = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  cache.put('admin_session_' + adminToken, '1', ADMIN_SESSION_TTL_SECONDS);

  return {
    ok: true,
    adminToken,
    expiresInSeconds: ADMIN_SESSION_TTL_SECONDS,
  };
}

function cerrarSesionAdmin_(adminToken) {
  if (adminToken) {
    CacheService.getScriptCache().remove('admin_session_' + String(adminToken));
  }
  return { ok: true };
}

function requireAdminSession_(adminToken) {
  const token = String(adminToken || '').trim();
  const valid = token && CacheService.getScriptCache().get('admin_session_' + token) === '1';
  if (!valid) {
    const err = new Error('Sesión expirada o no autorizada. Vuelve a iniciar sesión.');
    err.code = 'UNAUTHORIZED';
    throw err;
  }
}

/* ===================== CONFIGURACIÓN AUTOMÁTICA ===================== */

/**
 * Ejecuta esta función UNA VEZ desde el editor de Apps Script.
 * Crea la carpeta raíz "PhotoShare" en tu Drive y el Spreadsheet de metadatos.
 * Luego imprime los IDs en el registro de ejecución para que los pegues en Config.gs
 * (o los guarda en ScriptProperties automáticamente).
 */
function obtenerOCrearCarpetaRaiz_() {
  const props = PropertiesService.getScriptProperties();
  const configId = (CONFIG.ROOT_FOLDER_ID || '').trim();
  const propId = (props.getProperty('ROOT_FOLDER_ID') || '').trim();
  const rootId = configId || propId;

  if (rootId) {
    try {
      const existing = DriveApp.getFolderById(rootId);
      if (!existing.isTrashed()) {
        return existing;
      }
      if (configId) {
        throw new Error('La carpeta raíz configurada en CONFIG.ROOT_FOLDER_ID está en la papelera.');
      }
      Logger.log('La carpeta raíz estaba en la papelera (' + rootId + '). Se creará una nueva.');
    } catch (err) {
      if (configId) {
        throw new Error('No se pudo acceder a CONFIG.ROOT_FOLDER_ID (' + configId + '): ' + err.message);
      }
      Logger.log('No se pudo acceder a ROOT_FOLDER_ID (' + rootId + '): ' + err.message);
    }
  }

  const folder = DriveApp.createFolder('PhotoShare');
  props.setProperty('ROOT_FOLDER_ID', folder.getId());
  Logger.log('Nueva carpeta raíz creada. ROOT_FOLDER_ID: ' + folder.getId());
  return folder;
}

function obtenerOCrearSpreadsheet_() {
  const props = PropertiesService.getScriptProperties();
  const configId = (CONFIG.SHEET_ID || '').trim();
  const propId = (props.getProperty('SHEET_ID') || '').trim();
  const sheetId = configId || propId;

  if (sheetId) {
    try {
      const ss = SpreadsheetApp.openById(sheetId);
      ensureSheetHeaders_(ss, CONFIG.SHEET_EVENTS, [
        'id', 'nombre', 'descripcion', 'carpetaDriveId',
        'tokenAcceso', 'fechaCreacion', 'estado'
      ]);
      ensureSheetHeaders_(ss, CONFIG.SHEET_PHOTOS, [
        'id', 'eventoId', 'nombreArchivo', 'driveFileId',
        'formato', 'tamanoBytes', 'fechaSubida'
      ]);
      return ss;
    } catch (err) {
      if (configId) {
        throw new Error('No se pudo acceder a CONFIG.SHEET_ID (' + configId + '): ' + err.message);
      }
      Logger.log('No se pudo acceder a SHEET_ID (' + sheetId + '): ' + err.message);
    }
  }

  const ss = SpreadsheetApp.create('PhotoShare_DB');
  props.setProperty('SHEET_ID', ss.getId());

  const shEvents = ss.getSheets()[0];
  shEvents.setName(CONFIG.SHEET_EVENTS);
  shEvents.appendRow([
    'id', 'nombre', 'descripcion', 'carpetaDriveId',
    'tokenAcceso', 'fechaCreacion', 'estado'
  ]);

  const shPhotos = ss.insertSheet(CONFIG.SHEET_PHOTOS);
  shPhotos.appendRow([
    'id', 'eventoId', 'nombreArchivo', 'driveFileId',
    'formato', 'tamanoBytes', 'fechaSubida'
  ]);

  Logger.log('Nuevo Spreadsheet creado. SHEET_ID: ' + ss.getId());
  return ss;
}

function ensureSheetHeaders_(ss, name, headers) {
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
  }
  if (sh.getLastRow() === 0) {
    sh.appendRow(headers);
  }
  return sh;
}

function configurarTodo() {
  const folder = obtenerOCrearCarpetaRaiz_();
  const ss = obtenerOCrearSpreadsheet_();

  const rootId = folder.getId();
  const sheetId = ss.getId();

  Logger.log('ROOT_FOLDER_ID: ' + rootId);
  Logger.log('SHEET_ID: ' + sheetId);
  return { ROOT_FOLDER_ID: rootId, SHEET_ID: sheetId };
}

function obtenerEstado_() {
  const props = PropertiesService.getScriptProperties();
  const rootId = (CONFIG.ROOT_FOLDER_ID || props.getProperty('ROOT_FOLDER_ID') || '').trim();
  const sheetId = (CONFIG.SHEET_ID || props.getProperty('SHEET_ID') || '').trim();

  const status = {
    ok: true,
    rootFolder: { configured: Boolean(rootId), accessible: false, trashed: null },
    spreadsheet: { configured: Boolean(sheetId), accessible: false },
  };

  if (rootId) {
    try {
      const f = DriveApp.getFolderById(rootId);
      status.rootFolder.accessible = true;
      status.rootFolder.trashed = f.isTrashed();
      status.rootFolder.name = f.getName();
    } catch (err) {
      status.rootFolder.error = err.message;
    }
  }

  if (sheetId) {
    try {
      const ss = SpreadsheetApp.openById(sheetId);
      status.spreadsheet.accessible = true;
      status.spreadsheet.name = ss.getName();
      status.spreadsheet.hasEventsSheet = Boolean(ss.getSheetByName(CONFIG.SHEET_EVENTS));
      status.spreadsheet.hasPhotosSheet = Boolean(ss.getSheetByName(CONFIG.SHEET_PHOTOS));
    } catch (err) {
      status.spreadsheet.error = err.message;
    }
  }

  return status;
}

function getConfigValue(key) {
  const props = PropertiesService.getScriptProperties();
  if (CONFIG[key]) return CONFIG[key];
  const stored = props.getProperty(key);
  if (stored) return stored;

  // Si falta, intentamos autoconfigurar
  configurarTodo();
  return props.getProperty(key);
}

/* ===================== HELPERS DE DATOS ===================== */

function getSheet_(name) {
  const ss = obtenerOCrearSpreadsheet_();
  const headers = name === CONFIG.SHEET_EVENTS
    ? ['id', 'nombre', 'descripcion', 'carpetaDriveId', 'tokenAcceso', 'fechaCreacion', 'estado']
    : ['id', 'eventoId', 'nombreArchivo', 'driveFileId', 'formato', 'tamanoBytes', 'fechaSubida'];
  return ensureSheetHeaders_(ss, name, headers);
}

function listarEventos() {
  const sh = getSheet_(CONFIG.SHEET_EVENTS);
  const rows = sh.getDataRange().getValues();
  if (rows.length <= 1) return [];

  const headers = rows[0];
  return rows.slice(1).map((row) => {
    const obj = {};
    headers.forEach((h, i) => (obj[h] = row[i]));
    obj.estado = obj.estado === true || String(obj.estado).toLowerCase() === 'true';
    obj.carpetaDriveUrl = obj.carpetaDriveId
      ? `https://drive.google.com/drive/folders/${obj.carpetaDriveId}`
      : '';
    return obj;
  }).reverse();
}

function obtenerEventoPublico_(id, token) {
  if (!id) throw new Error('Falta el ID del evento');
  const ev = buscarEvento_(id);
  if (!ev) return { ok: false, error: 'Evento no encontrado' };
  if (!token || !timingSafeEqual_(ev.tokenAcceso, token)) {
    return { ok: false, error: 'El enlace del evento no es válido' };
  }
  return {
    ok: true,
    event: {
      id: ev.id,
      nombre: ev.nombre,
      descripcion: ev.descripcion,
      fechaCreacion: ev.fechaCreacion,
      estado: ev.estado,
    },
  };
}

function buscarEvento_(id) {
  const sh = getSheet_(CONFIG.SHEET_EVENTS);
  const rows = sh.getDataRange().getValues();
  const headers = rows[0];
  const idIdx = headers.indexOf('id');

  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][idIdx]) === String(id)) {
      const ev = {};
      headers.forEach((h, j) => (ev[h] = rows[i][j]));
      ev.estado = ev.estado === true || String(ev.estado).toLowerCase() === 'true';
      ev._rowIndex = i + 1; // fila 1-based en la hoja
      return ev;
    }
  }
  return null;
}

/* ===================== EVENTOS ===================== */

function crearEvento(body) {
  const nombre = String(body.nombre || '').trim();
  const descripcion = String(body.descripcion || '').trim();
  if (!nombre) throw new Error('El nombre del evento es obligatorio');

  const id = body.id || generarId_();
  const tokenAcceso = body.tokenAcceso || generarId_() + generarId_();

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  let eventFolder = null;

  try {
    // Validar/obtener la hoja antes de crear la carpeta para evitar carpetas huérfanas
    const sh = getSheet_(CONFIG.SHEET_EVENTS);

    // Crear carpeta del evento dentro de una carpeta raíz válida (no en papelera)
    const rootFolder = obtenerOCrearCarpetaRaiz_();
    const safeName = nombre.replace(/[\\/:*?"<>|]/g, '_');
    eventFolder = rootFolder.createFolder(`Evento_${safeName}_${id}`);

    const fecha = new Date();
    const carpetaDriveId = eventFolder.getId();
    const carpetaDriveUrl = eventFolder.getUrl();

    sh.appendRow([
      id,
      nombre,
      descripcion,
      carpetaDriveId,
      tokenAcceso,
      fecha.toISOString(),
      true
    ]);

    return {
      ok: true,
      event: {
        id,
        nombre,
        descripcion,
        carpetaDriveId,
        carpetaDriveUrl,
        tokenAcceso,
        fechaCreacion: fecha.toISOString(),
        estado: true,
      },
    };
  } catch (err) {
    if (eventFolder) {
      try {
        eventFolder.setTrashed(true);
      } catch (trashErr) {
        Logger.log('No se pudo limpiar la carpeta huérfana: ' + trashErr.message);
      }
    }
    throw err;
  } finally {
    lock.releaseLock();
  }
}

function cerrarEvento(id) {
  if (!id) throw new Error('Falta el ID del evento');
  const ev = buscarEvento_(id);
  if (!ev) throw new Error('Evento no encontrado');

  const sh = getSheet_(CONFIG.SHEET_EVENTS);
  const headers = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  const estadoCol = headers.indexOf('estado') + 1;
  sh.getRange(ev._rowIndex, estadoCol).setValue(false);

  return { ok: true, id };
}

/* ===================== SUBIDA DE FOTOS ===================== */

function subirFotografias(body) {
  const eventId = body.eventId;
  const token = body.token || '';
  const files = Array.isArray(body.files) ? body.files : [];

  if (!eventId) throw new Error('Falta eventId');
  if (!files.length) throw new Error('No se recibieron archivos');
  if (files.length > CONFIG.MAX_FILES_PER_UPLOAD) {
    throw new Error(`Máximo ${CONFIG.MAX_FILES_PER_UPLOAD} fotos por envío`);
  }

  const ev = buscarEvento_(eventId);
  if (!ev) throw new Error('Evento no encontrado');
  if (!ev.estado) throw new Error('El evento está cerrado');
  if (String(ev.tokenAcceso) !== String(token)) throw new Error('Token inválido');

  const folder = DriveApp.getFolderById(ev.carpetaDriveId);
  const maxBytes = CONFIG.MAX_FILE_SIZE_MB * 1024 * 1024;
  const shPhotos = getSheet_(CONFIG.SHEET_PHOTOS);
  const subidas = [];

  files.forEach((f) => {
    try {
      validarArchivo_(f, maxBytes);
      const bytes = Utilities.base64Decode(f.base64);
      const blob = Utilities.newBlob(bytes, f.tipo, f.nombreArchivo);
      const driveFile = folder.createFile(blob);

      const registroId = generarId_();
      shPhotos.appendRow([
        registroId,
        eventId,
        f.nombreArchivo,
        driveFile.getId(),
        f.tipo,
        f.tamanoBytes || bytes.length,
        new Date().toISOString()
      ]);
      subidas.push({ nombre: f.nombreArchivo, driveFileId: driveFile.getId() });
    } catch (fileErr) {
      // Si un archivo falla, continuamos con los demás
      subidas.push({ nombre: f.nombreArchivo, error: fileErr.message });
    }
  });

  const okCount = subidas.filter((s) => !s.error).length;
  return {
    ok: okCount > 0,
    mensaje: `Se subieron ${okCount} de ${files.length} fotografía(s) correctamente.`,
    subidas,
  };
}

function validarArchivo_(archivo, maxBytes) {
  if (!archivo || !archivo.base64) throw new Error('Archivo vacío');
  if (!CONFIG.ALLOWED_MIMES.includes(archivo.tipo)) {
    throw new Error(`Formato no permitido: ${archivo.tipo}`);
  }
  const size = archivo.tamanoBytes || Math.floor((archivo.base64.length * 3) / 4);
  if (size > maxBytes) {
    throw new Error(`El archivo supera ${CONFIG.MAX_FILE_SIZE_MB} MB`);
  }
  if (!archivo.nombreArchivo || archivo.nombreArchivo.length > 150) {
    throw new Error('Nombre de archivo inválido');
  }
}

/* ===================== UTILIDADES ===================== */

function generarId_() {
  const chars = 'abcdef0123456789';
  let out = '';
  for (let i = 0; i < 12; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}