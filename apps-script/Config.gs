/**
 * Configuración de PhotoShare
 * Puedes dejar los IDs vacíos ("") y ejecutar configurarTodo() una vez en Apps Script
 * para que se creen automáticamente la carpeta de Drive y la hoja de cálculo.
 */
const CONFIG = {
  // Déjalos vacíos y ejecuta configurarTodo() desde el editor de Apps Script
  ROOT_FOLDER_ID: '',
  SHEET_ID: '',

  // Límites del MVP (ajústalos si lo necesitas)
  MAX_FILE_SIZE_MB: 5,
  MAX_FILES_PER_UPLOAD: 5,
  ALLOWED_MIMES: ['image/jpeg', 'image/png', 'image/webp'],

  // Nombres de hojas dentro del Spreadsheet
  SHEET_EVENTS: 'Eventos',
  SHEET_PHOTOS: 'Fotografias',
};