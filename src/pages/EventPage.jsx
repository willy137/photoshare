import { useEffect, useState } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Calendar, Lock, ArrowLeft, Upload } from 'lucide-react';
import { getEventById } from '../services/eventService';
import { usePhotoUpload } from '../hooks/usePhotoUpload';
import PhotoSelector from '../components/PhotoSelector';
import PhotoPreview from '../components/PhotoPreview';
import UploadProgress from '../components/UploadProgress';

export default function EventPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';

  const [event, setEvent] = useState(null);
  const [loadingEvent, setLoadingEvent] = useState(true);

  const {
    previews,
    progress,
    statusMessage,
    uploading,
    addFiles,
    removeFile,
    clearSelection,
    submitUpload,
  } = usePhotoUpload(id, token);

  useEffect(() => {
    let active = true;
    setLoadingEvent(true);
    getEventById(id, token)
      .then((ev) => { if (active) setEvent(ev); })
      .catch((err) => {
        if (active) {
          setEvent(null);
          toast.error(err.message || 'No se pudo cargar el evento');
        }
      })
      .finally(() => { if (active) setLoadingEvent(false); });
    return () => { active = false; };
  }, [id, token]);

  const handleFilesSelected = (fileList) => {
    const errors = addFiles(fileList);
    if (errors?.length) {
      errors.forEach((msg) => toast.error(msg));
    }
  };

  const handleSubmit = async () => {
    const res = await submitUpload();
    if (res?.ok) {
      toast.success(res.mensaje || '¡Fotografías subidas con éxito!');
    } else {
      toast.error(res?.error || 'No se pudieron subir las fotos.');
    }
  };

  if (loadingEvent) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: '2rem' }}>
        <p>Cargando evento...</p>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: '2rem' }}>
        <h2>Evento no encontrado</h2>
        <p style={{ color: 'var(--muted)', margin: '0.75rem 0 1.25rem' }}>
          El enlace no corresponde a ningún evento activo.
        </p>
        <Link to="/" className="btn btn-secondary">
          <ArrowLeft size={18} /> Volver al inicio
        </Link>
      </div>
    );
  }

  if (!event.estado) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: '2.25rem 1.5rem' }}>
        <div className="icon-bubble" style={{ background: 'var(--danger-soft)', color: 'var(--danger)' }}>
          <Lock size={24} />
        </div>
        <h2 className="section-title">Este evento está cerrado</h2>
        <p style={{ color: 'var(--muted)', margin: '0.75rem 0 1.25rem' }}>
          Las cargas de fotografías para «{event.nombre}» ya no están disponibles.
        </p>
        <Link to="/" className="btn btn-secondary">
          <ArrowLeft size={18} /> Volver al inicio
        </Link>
      </div>
    );
  }

  return (
    <div className="card">
      <h1 className="wedding-title" style={{ fontSize: '1.8rem' }}>{event.nombre}</h1>
      {event.descripcion && (
        <p className="wedding-subtitle">{event.descripcion}</p>
      )}
      {event.fechaCreacion && (
        <p style={{ textAlign: 'center', color: 'var(--muted)', fontSize: '0.85rem', marginBottom: '1.25rem' }}>
          <Calendar size={14} style={{ verticalAlign: 'middle', marginRight: 4 }} />
          {new Date(event.fechaCreacion).toLocaleDateString('es-AR', {
            day: 'numeric', month: 'long', year: 'numeric'
          })}
        </p>
      )}

      <PhotoSelector onFilesSelected={handleFilesSelected} disabled={uploading} />

      <PhotoPreview previews={previews} onRemove={removeFile} disabled={uploading} />

      {(uploading || progress > 0) && (
        <UploadProgress progress={progress} statusMessage={statusMessage} />
      )}

      <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.5rem', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
        {previews.length > 0 && (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={clearSelection}
            disabled={uploading}
          >
            Limpiar selección
          </button>
        )}
        <button
          type="button"
          className="btn btn-primary"
          onClick={handleSubmit}
          disabled={uploading || previews.length === 0}
        >
          <Upload size={18} /> {uploading ? 'Subiendo...' : 'Subir fotografías'}
        </button>
      </div>
    </div>
  );
}