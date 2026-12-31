import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Plus,
  QrCode,
  ExternalLink,
  Lock,
  LogOut,
  RefreshCw,
  FolderOpen,
  AlertTriangle,
  ShieldCheck,
} from 'lucide-react';
import {
  listEvents,
  createEvent,
  closeEvent,
  buildEventUrl,
  isBackendConfigured,
  getAdminToken,
  clearAdminToken,
  adminLogin,
  adminLogout,
} from '../services/eventService';
import QRGenerator from '../components/QRGenerator';

export default function AdminPage() {
  const [unlocked, setUnlocked] = useState(() =>
    isBackendConfigured ? Boolean(getAdminToken()) : false
  );
  const [pass, setPass] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [qrEvent, setQrEvent] = useState(null);

  const handleUnauthorized = useCallback((err) => {
    if (err?.code === 'UNAUTHORIZED') {
      clearAdminToken();
      setUnlocked(false);
      setEvents([]);
      setQrEvent(null);
      return true;
    }
    return false;
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const list = await listEvents();
      setEvents(list);
    } catch (err) {
      handleUnauthorized(err);
      toast.error(err.message || 'No se pudieron cargar los eventos');
    } finally {
      setLoading(false);
    }
  }, [handleUnauthorized]);

  useEffect(() => {
    if (unlocked) load();
  }, [unlocked, load]);

  const handleUnlock = async (e) => {
    e.preventDefault();
    if (!pass) {
      toast.error('Ingresa tu contraseña');
      return;
    }
    setLoggingIn(true);
    try {
      await adminLogin(pass);
      setPass('');
      setUnlocked(true);
      toast.success('Sesión iniciada');
    } catch (err) {
      toast.error(err.message || 'Contraseña incorrecta');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await adminLogout();
    setUnlocked(false);
    setEvents([]);
    setQrEvent(null);
    toast.success('Sesión cerrada');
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
          : 'Evento creado (sin carpeta en Drive)'
      );
      setQrEvent(ev);
    } catch (err) {
      handleUnauthorized(err);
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
      handleUnauthorized(err);
      toast.error(err.message || 'No se pudo cerrar el evento');
    }
  };

  if (!unlocked) {
    return (
      <div className="card" style={{ maxWidth: 430, margin: '2rem auto', textAlign: 'center' }}>
        <div className="icon-bubble">
          <ShieldCheck size={24} />
        </div>
        <h2 className="section-title" style={{ marginBottom: '0.4rem' }}>
          Acceso restringido
        </h2>
        <p style={{ color: 'var(--muted)', fontSize: '0.92rem', marginBottom: '1.35rem' }}>
          Ingresa tu contraseña de administrador para gestionar los eventos.
        </p>

        {!isBackendConfigured && (
          <div className="card alert-warning" style={{ textAlign: 'left', padding: '0.85rem 1rem', boxShadow: 'none' }}>
            <AlertTriangle size={18} style={{ flexShrink: 0 }} />
            <span>
              Configura <code>VITE_APPS_SCRIPT_URL</code> en <code>.env</code> y despliega Apps Script para habilitar el inicio de sesión seguro.
            </span>
          </div>
        )}

        <form onSubmit={handleUnlock} style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
          <input
            type="password"
            className="input"
            placeholder="Contraseña"
            autoComplete="current-password"
            value={pass}
            onChange={(e) => setPass(e.target.value)}
            disabled={loggingIn || !isBackendConfigured}
            autoFocus
          />
          <button
            type="submit"
            className="btn btn-primary"
            disabled={loggingIn || !isBackendConfigured}
          >
            <Lock size={16} /> {loggingIn ? 'Verificando...' : 'Ingresar'}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '1.1rem' }}>
        <h1 className="section-title">Panel de eventos</h1>
        <button type="button" className="btn btn-secondary" onClick={handleLogout}>
          <LogOut size={16} /> Cerrar sesión
        </button>
      </div>

      <div className="card" style={{ marginBottom: '1.25rem' }}>
        <h2 className="section-title" style={{ fontSize: '1.4rem', marginBottom: '0.9rem' }}>
          Crear nuevo evento
        </h2>
        <form onSubmit={handleCreate} style={{ display: 'grid', gap: '0.8rem' }}>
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
          <h3 className="section-title" style={{ fontSize: '1.45rem', marginBottom: '0.9rem', textAlign: 'center' }}>
            QR de «{qrEvent.nombre}»
          </h3>
          <QRGenerator
            url={buildEventUrl(qrEvent)}
            fileName={`qr-${qrEvent.nombre.replace(/\s+/g, '-').toLowerCase()}`}
          />
        </div>
      )}

      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem', gap: '0.5rem', flexWrap: 'wrap' }}>
          <h2 className="section-title" style={{ fontSize: '1.4rem' }}>
            Eventos ({events.length})
          </h2>
          <button type="button" className="btn btn-secondary" onClick={load} disabled={loading}>
            <RefreshCw size={16} /> {loading ? 'Cargando...' : 'Actualizar'}
          </button>
        </div>

        {!loading && events.length === 0 && (
          <p style={{ color: 'var(--muted)', textAlign: 'center', padding: '1.25rem 0.5rem' }}>
            Aún no hay eventos creados.
          </p>
        )}

        <div style={{ display: 'grid', gap: '0.85rem' }}>
          {events.map((ev) => {
            const url = buildEventUrl(ev);
            return (
              <div key={ev.id} className="event-item">
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '0.5rem',
                  flexWrap: 'wrap',
                }}>
                  <strong style={{ fontSize: '1.02rem' }}>{ev.nombre}</strong>
                  <span className={`badge ${ev.estado ? 'badge-active' : 'badge-closed'}`}>
                    {ev.estado ? 'Activo' : 'Cerrado'}
                  </span>
                </div>
                {ev.descripcion && (
                  <p style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>{ev.descripcion}</p>
                )}
                <p style={{ fontSize: '0.78rem', color: 'var(--muted)', wordBreak: 'break-all' }}>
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
