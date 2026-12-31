import imageCompression from 'browser-image-compression';

export async function compressImage(file) {
  // Si pesa menos de 1.5 MB, no hace falta recomprimir
  if (file.size <= 1.5 * 1024 * 1024) return file;

  try {
    return await imageCompression(file, {
      maxSizeMB: 1.5,
      maxWidthOrHeight: 1920,
      useWebWorker: true,
      fileType: file.type,
    });
  } catch (err) {
    console.warn('No se pudo comprimir, se usará original:', err);
    return file;
  }
}