import { X } from 'lucide-react';

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function PhotoPreview({ previews, onRemove, disabled }) {
  if (!previews.length) return null;

  return (
    <div style={{ marginTop: '1.25rem' }}>
      <h3 style={{ fontSize: '1rem', marginBottom: '0.5rem' }}>
        Vista previa ({previews.length})
      </h3>
      <div className="grid-photos">
        {previews.map((p, index) => (
          <div className="photo-item" key={`${p.name}-${index}`}>
            <img src={p.url} alt={p.name} />
            <button
              type="button"
              className="photo-remove"
              onClick={() => onRemove(index)}
              disabled={disabled}
              aria-label={`Quitar ${p.name}`}
              title="Quitar foto"
            >
              <X size={16} />
            </button>
            <div style={{
              position: 'absolute', bottom: 0, left: 0, right: 0,
              background: 'linear-gradient(transparent, rgba(0,0,0,0.65))',
              color: '#fff', fontSize: '0.7rem', padding: '0.4rem 0.5rem',
              whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'
            }}>
              {formatBytes(p.file.size)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}