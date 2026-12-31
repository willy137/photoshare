export const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_FILE_SIZE_MB = 5;
export const MAX_FILES_PER_UPLOAD = 5;

export function validateFile(file) {
  if (!ALLOWED_TYPES.includes(file.type)) {
    return `Formato no permitido (${file.name}). Usa JPG, PNG o WEBP.`;
  }
  const maxBytes = MAX_FILE_SIZE_MB * 1024 * 1024;
  if (file.size > maxBytes) {
    return `"${file.name}" supera los ${MAX_FILE_SIZE_MB} MB permitidos.`;
  }
  return null;
}

export function validateSelection(files) {
  const valid = [];
  const errors = [];

  if (files.length > MAX_FILES_PER_UPLOAD) {
    errors.push(`Máximo ${MAX_FILES_PER_UPLOAD} fotografías por envío.`);
  }

  for (const file of files.slice(0, MAX_FILES_PER_UPLOAD)) {
    const err = validateFile(file);
    if (err) errors.push(err);
    else valid.push(file);
  }
  return { valid, errors };
}

export function sanitizeFileName(name) {
  const base = name.replace(/\.[^/.]+$/, '');
  const ext = (name.match(/\.[^/.]+$/) || ['.jpg'])[0].toLowerCase();
  const clean = base
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 60);
  return `${clean || 'foto'}_${Date.now()}${ext}`;
}