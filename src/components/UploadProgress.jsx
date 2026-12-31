export default function UploadProgress({ progress, statusMessage }) {
  return (
    <div style={{ marginTop: '1.1rem' }}>
      <div style={{
        height: 10,
        background: 'var(--primary-soft)',
        borderRadius: 999,
        overflow: 'hidden',
      }}>
        <div style={{
          width: `${progress}%`,
          height: '100%',
          background: 'linear-gradient(90deg, var(--primary) 0%, #40916c 100%)',
          borderRadius: 999,
          transition: 'width 0.3s ease',
        }} />
      </div>
      <p style={{ marginTop: '0.5rem', fontSize: '0.88rem', color: 'var(--muted)', textAlign: 'center', fontWeight: 500 }}>
        {statusMessage || '...'} {progress > 0 ? `(${progress}%)` : ''}
      </p>
    </div>
  );
}
