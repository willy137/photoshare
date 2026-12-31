import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import toast from 'react-hot-toast';
import { Download, Copy, Check } from 'lucide-react';

export default function QRGenerator({ url, fileName = 'qr-evento' }) {
  const [dataUrl, setDataUrl] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    if (!url) { setDataUrl(''); return; }
    QRCode.toDataURL(url, {
      width: 320,
      margin: 2,
      color: { dark: '#1b2620', light: '#ffffff' },
    }).then((d) => { if (active) setDataUrl(d); })
      .catch((err) => console.error('Error QR:', err));
    return () => { active = false; };
  }, [url]);

  const handleDownload = () => {
    if (!dataUrl) return;
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `${fileName}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast.success('QR descargado');
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success('Enlace copiado');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('No se pudo copiar el enlace');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.85rem' }}>
      {dataUrl ? (
        <div style={{
          padding: 12,
          borderRadius: 16,
          border: '1px solid var(--border)',
          background: '#fff',
          boxShadow: 'var(--shadow-sm)',
        }}>
          <img
            src={dataUrl}
            alt="Código QR del evento"
            style={{ width: 220, height: 220, display: 'block', borderRadius: 8 }}
          />
        </div>
      ) : (
        <div style={{ width: 220, height: 220, display: 'grid', placeItems: 'center', color: 'var(--muted)' }}>
          Generando QR...
        </div>
      )}
      <div style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap', justifyContent: 'center' }}>
        <button type="button" className="btn btn-primary" onClick={handleDownload} disabled={!dataUrl}>
          <Download size={18} /> Descargar QR
        </button>
        <button type="button" className="btn btn-secondary" onClick={handleCopy}>
          {copied ? <Check size={18} /> : <Copy size={18} />} {copied ? 'Copiado' : 'Copiar enlace'}
        </button>
      </div>
      <p style={{ fontSize: '0.8rem', color: 'var(--muted)', wordBreak: 'break-all', textAlign: 'center', maxWidth: 520 }}>
        {url}
      </p>
    </div>
  );
}
