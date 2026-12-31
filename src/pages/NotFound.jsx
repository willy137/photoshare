import { Link } from 'react-router-dom';
import { ArrowLeft, Camera } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="card" style={{ textAlign: 'center', padding: '2.5rem 1.5rem' }}>
      <Camera size={40} color="#c5a059" style={{ marginBottom: '0.75rem' }} />
      <h1 className="wedding-title">404 · Página no encontrada</h1>
      <p style={{ color: 'var(--muted)', margin: '0.75rem 0 1.5rem' }}>
        La dirección que buscas no existe o fue movida.
      </p>
      <Link to="/" className="btn btn-primary">
        <ArrowLeft size={18} /> Volver al inicio
      </Link>
    </div>
  );
}