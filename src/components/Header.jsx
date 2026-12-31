import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';

export default function Header() {
  return (
    <header className="header">
      <div className="container header-inner">
        <Link to="/" className="brand">
          <Heart size={20} color="#c5a059" fill="#c5a059" />
          Photo<span>Share</span>
        </Link>
        <nav>
          <Link to="/admin" className="btn btn-secondary" style={{ padding: '0.5rem 0.9rem' }}>
            Administración
          </Link>
        </nav>
      </div>
    </header>
  );
}