import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';

export default function Header() {
  return (
    <header className="header">
      <div className="container header-inner">
        <Link to="/" className="brand">
          <span className="brand-icon" aria-hidden="true">
            <Heart size={18} color="#2d6a4f" fill="#2d6a4f" />
          </span>
          Photo<span>Share</span>
        </Link>
      </div>
    </header>
  );
}
