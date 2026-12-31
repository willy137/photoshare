export default function UploadProgress({ progress, statusMessage }) {
  return (
    <div style={{ marginTop: '1rem' }}>
      <div style={{
        height: 10, background: '#f2ede4', borderRadius: 999, overflow: 'hidden'
      }}>
        <div style={{
          width: `${progress}%`,
          height: '100%',
          background: 'var(--gold)',
          transition: 'width 0.3s ease',
        }} />
      </div>
      <p style={{ marginTop: '0.5rem', fontSize: '0.9rem', color: 'var(--muted)', textAlign: 'center' }}>
        {statusMessage || '...'} {progress > 0 ? `(${progress}%)` : ''}
      </p>
    </div>
  );
}