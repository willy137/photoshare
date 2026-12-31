import { useRef, useState } from 'react';
import { UploadCloud } from 'lucide-react';
import { ALLOWED_TYPES, MAX_FILE_SIZE_MB, MAX_FILES_PER_UPLOAD } from '../utils/imageValidation';

export default function PhotoSelector({ onFilesSelected, disabled }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  const handleFiles = (fileList) => {
    if (!fileList || !fileList.length) return;
    onFilesSelected(fileList);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    if (disabled) return;
    handleFiles(e.dataTransfer.files);
  };

  return (
    <div>
      <div
        className="dropzone"
        onClick={() => !disabled && inputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); if (!disabled) setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        style={{
          opacity: disabled ? 0.5 : 1,
          borderColor: dragging ? 'var(--gold-dark)' : undefined,
          background: dragging ? '#f5edd9' : undefined,
        }}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => { if (e.key === 'Enter' && !disabled) inputRef.current?.click(); }}
      >
        <UploadCloud size={36} color="#c5a059" style={{ marginBottom: '0.5rem' }} />
        <p style={{ fontWeight: 600, marginBottom: '0.25rem' }}>
          Toca para seleccionar fotos o arrástralas aquí
        </p>
        <p style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>
          JPG, PNG o WEBP · Máx. {MAX_FILE_SIZE_MB} MB por foto · Hasta {MAX_FILES_PER_UPLOAD} por envío
        </p>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={ALLOWED_TYPES.join(',')}
        multiple
        disabled={disabled}
        style={{ display: 'none' }}
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = '';
        }}
      />
    </div>
  );
}