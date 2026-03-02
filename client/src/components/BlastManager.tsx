import { useState, useEffect } from 'react';
import '../styles/BlastManager.css';

export const BlastManager = () => {
  const [databases, setDatabases] = useState<any[]>([]);
  const [selectedDb, setSelectedDb] = useState('');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<string | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [showManager, setShowManager] = useState(false);
  const [progress, setProgress] = useState<Record<string, any>>({});

  const fetchDBs = async () => {
    try {
      const res = await fetch("/api/databases/");
      const data = await res.json();
      setDatabases(data);
    } catch (e) {
      console.error("Error al cargar las bases de datos:", e);
    }
  };

  useEffect(() => {
    fetchDBs();
    const es = new EventSource("/api/databases/stream");

    es.addEventListener('update', (e: any) => {
      const data = JSON.parse(e.data);
      setProgress(data); // Actualiza el estado de progreso

      // Si una descarga llega al 100%, refrescamos la lista para mostrar el check verde
      if (Object.values(data).includes(100)) {
        fetchDBs();
      }
    });

    return () => es.close();
  }, []);

  const runBlast = async () => {
    if (!query.trim() || !selectedDb) return alert("Faltan datos");
    setIsSearching(true);
    setResults(null);
    try {
      const res = await fetch('/api/blast/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: query, db_name: selectedDb })
      });
      const d = await res.json();
      setResults(d.results);
    } finally {
      setIsSearching(false);
    }
  };

  const isAnyDownloading = Object.keys(progress).length > 0;

  return (
    <div className="blast-wrapper">
      <section className="form-container">
        <h3>🚀 Búsqueda BLASTp</h3>
        <select
          className="select-field"
          value={selectedDb}
          onChange={e => setSelectedDb(e.target.value)}
        >
          <option value="">-- Elige DB local --</option>
          {databases.filter(db => db.is_local).map(db => (
            <option key={db.name} value={db.name}>{db.name}</option>
          ))}
        </select>
        <textarea
          className="sequence-textarea"
          rows={6}
          value={query}
          onChange={e => setQuery(e.target.value.toUpperCase())}
          placeholder="Pega tu secuencia aquí..."
        />
        <button
          className="btn-align-main"
          onClick={runBlast}
          disabled={isSearching}
        >
          {isSearching ? "🔍 Buscando..." : "Lanzar BLAST"}
        </button>
      </section>

      {results && (
        <section className="results-card">
          <pre className="bio-output console">{results}</pre>
        </section>
      )}

      {/* Botón para alternar la visibilidad del gestor */}
      <button
        className="btn-outline"
        style={{ marginTop: '20px' }}
        onClick={() => setShowManager(!showManager)}
      >
        {showManager ? "Ocultar Gestión" : "Gestión Bases de Datos"}
      </button>

      {/* Sección del Gestor de Bases de Datos */}
      {showManager && (
        <div className="db-grid" style={{ marginTop: '20px' }}>
          {databases.map(db => {
            const p = progress[db.name];
            return (
              <div key={db.name} className={`db-item ${db.is_local ? 'is-local' : ''}`}>
                <div><strong>{db.name}</strong></div>
                <div className="db-action">
                  {db.is_local ? (
                    <span title="Instalada localmente">✅</span>
                  ) : p !== undefined ? (
                    <div className="download-control">
                      <span>{p}%</span>
                      <button
                        className="btn-cancel"
                        onClick={() => fetch(`/api/databases/cancel/${db.name}`, {method:'POST'})}
                      >
                        ✖
                      </button>
                    </div>
                  ) : (
                    <button
                      className="btn-sm"
                      disabled={isAnyDownloading}
                      onClick={() => fetch(`/api/databases/download/${db.name}`, {method:'POST'})}
                    >
                      Descargar
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};