import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Plus, QrCode, ExternalLink, Lock, RefreshCw, FolderOpen, AlertTriangle } from 'lucide-react';
import { listEvents, createEvent, closeEvent, buildEventUrl, isBackendConfigured } from '../services/eventService';
import QRGenerator from '../components/QRGenerator';

// ⚠️ En producción real, la autenticación debe validarse en Apps Script.
// Esta es solo una barrera básica de frontend para el MVP.
const ADMIN_PASSWORD = import.meta.env.VITE_ADMIN_PASSWORD || 'boda2026';

export default function AdminPage() {
  const [unlocked, setUnlocked] = useState(() => sessionStorage.getItem('ps_admin') === '1');
  const [pass, setPass] = useState('');
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [qrEvent, setQrEvent] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const list = await listEvents();
      setEvents(list);
    } catch (err) {
      toast.error(err.message || 'No se pudieron cargar los eventos');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (unlocked) load();
  }, [unlocked]);

  const handleUnlock = (e) => {
    e.preventDefault();
    if (pass === ADMIN_PASSWORD) {
      sessionStorage.setItem('ps_admin', '1');
      setUnlocked(true);
      toast.success('Panel desbloqueado');
    } else {
      toast.error('Contraseña incorrecta');
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!nombre.trim()) {
      toast.error('Escribe un nombre para el evento');
      return;
    }
    setCreating(true);
    try {
      const ev = await createEvent({ nombre, descripcion });
      setEvents((prev) => [ev, ...prev]);
      setNombre('');
      setDescripcion('');
      toast.success(
        ev.carpetaDriveId
          ? 'Evento y carpeta en Drive creados'
          : 'Evento creado (modo local, sin carpeta en Drive)'
      );
      setQrEvent(ev);
    } catch (err) {
      toast.error(err.message || 'Error al crear el evento');
    } finally {
      setCreating(false);
    }
  };

  const handleClose = async (id) => {
    if (!window.confirm('¿Cerrar este evento? Los participantes ya no podrán subir fotos.')) return;
    try {
      await closeEvent(id);
      setEvents((prev) => prev.map((ev) => (ev.id === id ? { ...ev, estado: false } : ev)));
      toast.success('Evento cerrado');
    } catch (err) {
      toast.error(err.message || 'No se pudo cerrar el evento');
    }
  };

  if (!unlocked) {
    return (
      <div className="card" style={{ maxWidth: 420, margin: '2rem auto', textAlign: 'center' }}>
        <Lock size={32} color="#c5a059" style={{ marginBottom: '0.5rem' }} />
        <h2 style={{ marginBottom: '0.5rem' }}>Panel de administración</h2>
        <p style={{ color: 'var(--muted)', fontSize: '0.9rem', marginBottom: '1.25rem' }}>
          Ingresa la contraseña para administrar los eventos de la boda.
        </p>
        <form onSubmit={handleUnlock} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <input
            type="password"
            className="input"
            placeholder="Contraseña"
            value={pass}
            onChange={(e) => setPass(e.target.value)}
            autoFocus
          />
          <button type="submit" className="btn btn-primary">Entrar</button>
        </form>
        <p style={{ fontSize: '0.75rem', color: 'var(--muted)', marginTop: '0.75rem' }}>
          Contraseña por defecto: <code>boda2026</code> (cámbiala con <code>VITE_ADMIN_PASSWORD</code> en <code>.env</code>)
        </p>
      </div>
    );
  }

  return (
    <div>
      {!isBackendConfigured && (
        <div
          className="card"
          style={{
            marginBottom: '1.25rem',
            borderColor: '#d97706',
            background: '#fffbeb',
            display: 'flex',
            gap: '0.75rem',
            alignItems: 'center',
          }}
        >
          <AlertTriangle size={20} color="#d97706" style={{ flexShrink: 0 }} />
          <p style={{ fontSize: '0.9rem', color: '#92400e', margin: 0 }}>
            <strong>Modo local:</strong> <code>VITE_APPS_SCRIPT_URL</code> no está cargada. Los eventos se guardarán solo en este navegador y <strong>no</strong> se creará ninguna carpeta en Google Drive. Reinicia <code>npm run dev</code> después de editar <code>.env</code>.
          </p>
        </div>
      )}

      <div className="card" style={{ marginBottom: '1.25rem' }}>
        <h2 style={{ fontFamily: 'Georgia, serif', marginBottom: '1rem' }}>Crear evento</h2>
        <form onSubmit={handleCreate} style={{ display: 'grid', gap: '0.75rem' }}>
          <input
            className="input"
            placeholder="Nombre del evento (ej: Boda de Ana y Luis)"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            disabled={creating}
          />
          <textarea
            className="textarea"
            placeholder="Descripción opcional (ej: ¡Gracias por acompañarnos!)"
            rows={2}
            value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)}
            disabled={creating}
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" className="btn btn-primary" disabled={creating}>
              <Plus size={18} /> {creating ? 'Creando...' : 'Crear evento'}
            </button>
          </div>
        </form>
      </div>

      {qrEvent && (
        <div className="card" style={{ marginBottom: '1.25rem' }}>
          <h3 style={{ fontFamily: 'Georgia, serif', marginBottom: '0.75rem', textAlign: 'center' }}>
            QR de «{qrEvent.nombre}»
          </h3>
          <QRGenerator
            url={buildEventUrl(qrEvent)}
            fileName={`qr-${qrEvent.nombre.replace(/\s+/g, '-').toLowerCase()}`}
          />
        </div>
      )}

      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
          <h2 style={{ fontFamily: 'Georgia, serif' }}>Eventos ({events.length})</h2>
          <button type="button" className="btn btn-secondary" onClick={load} disabled={loading}>
            <RefreshCw size={16} /> {loading ? 'Cargando...' : 'Actualizar'}
          </button>
        </div>

        {!loading && events.length === 0 && (
          <p style={{ color: 'var(--muted)', textAlign: 'center', padding: '1rem' }}>
            Aún no hay eventos. Crea el primero arriba ☝️
          </p>
        )}

        <div style={{ display: 'grid', gap: '0.75rem' }}>
          {events.map((ev) => {
            const url = buildEventUrl(ev);
            return (
              <div key={ev.id} style={{
                border: '1px solid var(--border)', borderRadius: 12, padding: '1rem',
                display: 'flex', flexDirection: 'column', gap: '0.5rem'
              }}>
                <div style={{
                  display: 'flex', justifyContent: 'space-between',
                  alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap'
                }}>
                  <strong>{ev.nombre}</strong>
                  <span className={`badge ${ev.estado ? 'badge-active' : 'badge-closed'}`}>
                    {ev.estado ? 'Activo' : 'Cerrado'}
                  </span>
                </div>
                {ev.descripcion && (
                  <p style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>{ev.descripcion}</p>
                )}
                <p style={{ fontSize: '0.8rem', color: 'var(--muted)', wordBreak: 'break-all' }}>
                  {url}
                </p>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.25rem' }}>
                  <button type="button" className="btn btn-secondary" onClick={() => setQrEvent(ev)}>
                    <QrCode size={16} /> Ver QR
                  </button>
                  <Link to={`/evento/${ev.id}?token=${ev.tokenAcceso}`} className="btn btn-secondary">
                    <ExternalLink size={16} /> Abrir evento
                  </Link>
                  {ev.carpetaDriveId && (
                    <a
                      href={ev.carpetaDriveUrl || `https://drive.google.com/drive/folders/${ev.carpetaDriveId}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-secondary"
                    >
                      <FolderOpen size={16} /> Ver carpeta Drive
                    </a>
                  )}
                  {ev.estado && (
                    <button type="button" className="btn btn-danger" onClick={() => handleClose(ev.id)}>
                      <Lock size={16} /> Cerrar evento
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}