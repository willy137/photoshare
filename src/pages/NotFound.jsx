import { Link } from 'react-router-dom';
import { ArrowLeft, Camera } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="card" style={{ textAlign: 'center', padding: '2.75rem 1.5rem' }}>
      <div className="icon-bubble">
        <Camera size={24} />
      </div>
      <h1 className="wedding-title" style={{ fontSize: '2.2rem' }}>Página no encontrada</h1>
      <p style={{ color: 'var(--muted)', margin: '0.6rem 0 1.5rem' }}>
        La dirección que buscas no existe o fue movida.
      </p>
      <Link to="/" className="btn btn-primary">
        <ArrowLeft size={18} /> Volver al inicio
      </Link>
    </div>
  );
}
