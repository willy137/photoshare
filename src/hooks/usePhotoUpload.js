import { useState, useCallback } from 'react';
import { validateSelection } from '../utils/imageValidation';
import { uploadPhotos } from '../services/uploadService';

export function usePhotoUpload(eventId, token) {
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [progress, setProgress] = useState(0);
  const [statusMessage, setStatusMessage] = useState('');
  const [uploading, setUploading] = useState(false);

  const addFiles = useCallback((fileList) => {
    const incoming = Array.from(fileList || []);
    const { valid, errors } = validateSelection([...selectedFiles, ...incoming]);

    const combined = [...selectedFiles, ...incoming].slice(0, 5);
    setSelectedFiles(combined);
    setPreviews(
      combined.map((f) => ({
        file: f,
        url: URL.createObjectURL(f),
        name: f.name,
      }))
    );
    return errors;
  }, [selectedFiles]);

  const removeFile = useCallback((index) => {
    setSelectedFiles((prev) => {
      const next = prev.filter((_, i) => i !== index);
      setPreviews(
        next.map((f) => ({ file: f, url: URL.createObjectURL(f), name: f.name }))
      );
      return next;
    });
  }, []);

  const clearSelection = useCallback(() => {
    setSelectedFiles([]);
    setPreviews([]);
    setProgress(0);
    setStatusMessage('');
  }, []);

  const submitUpload = useCallback(async () => {
    if (!selectedFiles.length) return { ok: false, error: 'Selecciona al menos una foto.' };
    setUploading(true);
    setProgress(5);
    setStatusMessage('Iniciando subida...');
    try {
      const result = await uploadPhotos({
        eventId,
        token,
        files: selectedFiles,
        onProgress: (p, msg) => {
          setProgress(p);
          setStatusMessage(msg);
        },
      });
      setSelectedFiles([]);
      setPreviews([]);
      return result;
    } catch (err) {
      return { ok: false, error: err.message };
    } finally {
      setUploading(false);
    }
  }, [selectedFiles, eventId, token]);

  return {
    selectedFiles,
    previews,
    progress,
    statusMessage,
    uploading,
    addFiles,
    removeFile,
    clearSelection,
    submitUpload,
  };
}