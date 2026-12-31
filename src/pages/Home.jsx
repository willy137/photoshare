import { Heart, QrCode, Upload, Images, Sparkles } from 'lucide-react';

export default function Home() {
  return (
    <div>
      <section className="card hero-card">
        <div className="eyebrow">
          <Sparkles size={13} /> Álbum compartido
        </div>
        <h1 className="wedding-title">
          Comparte cada momento especial
        </h1>
        <p className="wedding-subtitle" style={{ maxWidth: 540, margin: '0 auto' }}>
          Escanea el código QR del evento, elige tus fotografías favoritas y súbelas
          directamente a nuestro álbum privado. Sin registros ni instalaciones.
        </p>
        <div style={{ marginTop: '1.35rem', display: 'inline-flex', alignItems: 'center', gap: '0.45rem', color: 'var(--primary)', fontWeight: 600, fontSize: '0.9rem' }}>
          <Heart size={16} color="#c97b63" fill="#c97b63" />
          Solo necesitas la cámara de tu celular
        </div>
      </section>

      <section className="steps-grid">
        <div className="card step-card">
          <div className="icon-bubble">
            <QrCode size={24} />
          </div>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 700 }}>1. Escanea el QR</h3>
          <p style={{ color: 'var(--muted)', fontSize: '0.92rem', marginTop: '0.4rem' }}>
            Abre la cámara de tu celular y apunta al código QR que compartimos en la celebración.
          </p>
        </div>

        <div className="card step-card">
          <div className="icon-bubble icon-bubble-accent">
            <Images size={24} />
          </div>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 700 }}>2. Selecciona tus fotos</h3>
          <p style={{ color: 'var(--muted)', fontSize: '0.92rem', marginTop: '0.4rem' }}>
            Elige una o varias fotos (JPG, PNG o WEBP) y revisa la vista previa antes de enviarlas.
          </p>
        </div>

        <div className="card step-card">
          <div className="icon-bubble">
            <Upload size={24} />
          </div>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 700 }}>3. Sube al álbum</h3>
          <p style={{ color: 'var(--muted)', fontSize: '0.92rem', marginTop: '0.4rem' }}>
            Pulsa «Subir fotografías» y listo: se guardan de forma privada en la carpeta del evento.
          </p>
        </div>
      </section>
    </div>
  );
}
