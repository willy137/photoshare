import { compressImage } from '../utils/imageCompression';
import { sanitizeFileName } from '../utils/imageValidation';

const APPS_SCRIPT_URL = import.meta.env.VITE_APPS_SCRIPT_URL || '';

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(',')[1]);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export async function uploadPhotos({ eventId, token, files, onProgress }) {
  const preparados = [];

  for (let i = 0; i < files.length; i++) {
    onProgress?.(Math.round(((i + 0.5) / files.length) * 40), 'Optimizando imágenes...');
    const comprimida = await compressImage(files[i]);
    const base64 = await fileToBase64(comprimida);
    preparados.push({
      nombreArchivo: sanitizeFileName(files[i].name),
      tipo: comprimida.type,
      tamanoBytes: comprimida.size,
      base64,
    });
  }

  if (!APPS_SCRIPT_URL) {
    // Modo demo local si aún no configuraste Apps Script
    onProgress?.(100, 'Guardado en modo demostración');
    await new Promise((r) => setTimeout(r, 600));
    return {
      ok: true,
      mensaje: `Se recibieron ${files.length} fotografía(s) correctamente (modo local).`,
    };
  }

  onProgress?.(60, 'Subiendo a Google Drive...');

  const res = await fetch(APPS_SCRIPT_URL, {
    method: 'POST',
    // text/plain evita el preflight CORS que Apps Script no soporta
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({
      action: 'uploadPhotos',
      eventId,
      token,
      files: preparados,
    }),
  });

  onProgress?.(90, 'Verificando respuesta...');
  const data = await res.json();
  onProgress?.(100, data.ok ? '¡Fotografías subidas!' : 'Error al subir');

  if (!data.ok) throw new Error(data.error || 'Error al subir las fotografías');
  return data;
}