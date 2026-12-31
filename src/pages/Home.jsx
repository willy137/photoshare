import { Link } from 'react-router-dom';
import { Heart, QrCode, Upload, Images } from 'lucide-react';

export default function Home() {
  return (
    <div>
      <div className="card" style={{ textAlign: 'center', padding: '2.5rem 1.5rem' }}>
        <Heart size={40} color="#c5a059" fill="#c5a059" style={{ marginBottom: '0.75rem' }} />
        <h1 className="wedding-title" style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>
          PhotoShare · Bodas
        </h1>
        <p className="wedding-subtitle" style={{ maxWidth: 560, margin: '0 auto 1.5rem' }}>
          Comparte las fotos de nuestra boda en segundos. Escanea el código QR del evento,
          selecciona tus fotografías favoritas y súbelas directamente a nuestro álbum privado.
          Sin registro, sin instalar apps. 💍
        </p>
        <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link to="/admin" className="btn btn-primary">
            Panel de administración
          </Link>
        </div>
      </div>

      <div style={{
        display: 'grid', gap: '1rem', marginTop: '1.5rem',
        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))'
      }}>
        <div className="card" style={{ textAlign: 'center' }}>
          <QrCode size={32} color="#c5a059" style={{ marginBottom: '0.5rem' }} />
          <h3>1. Escanea el QR</h3>
          <p style={{ color: 'var(--muted)', fontSize: '0.92rem', marginTop: '0.35rem' }}>
            Abre la cámara de tu celular y apunta al código QR que compartimos en la boda.
          </p>
        </div>
        <div className="card" style={{ textAlign: 'center' }}>
          <Images size={32} color="#c5a059" style={{ marginBottom: '0.5rem' }} />
          <h3>2. Selecciona tus fotos</h3>
          <p style={{ color: 'var(--muted)', fontSize: '0.92rem', marginTop: '0.35rem' }}>
            Elige una o varias fotos (JPG, PNG o WEBP) y revisa la vista previa antes de enviar.
          </p>
        </div>
        <div className="card" style={{ textAlign: 'center' }}>
          <Upload size={32} color="#c5a059" style={{ marginBottom: '0.5rem' }} />
          <h3>3. Sube al álbum</h3>
          <p style={{ color: 'var(--muted)', fontSize: '0.92rem', marginTop: '0.35rem' }}>
            Pulsa «Subir fotografías» y listo: las guardamos en la carpeta privada del evento.
          </p>
        </div>
      </div>
    </div>
  );
}