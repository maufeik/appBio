import { useState, useEffect, useRef } from 'react';

export const BlastManager = () => {
  const [databases, setDatabases] = useState<any[]>([]);
  const [selectedDb, setSelectedDb] = useState('');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<string | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [showManager, setShowManager] = useState(false);
  const [progress, setProgress] = useState<Record<string, any>>({});

  const eventSourceRef = useRef<EventSource | null>(null);
  const lastCount = useRef(0);

  const fetchDBs = async () => {
    try {
      const res = await fetch("/api/databases/");
      const data = await res.json();
      setDatabases(data);
    } catch (e) { console.error(e); }
  };

  useEffect(() => {
    fetchDBs();
    const es = new EventSource("/api/databases/stream");
    eventSourceRef.current = es;
    es.addEventListener('update', (e: any) => {
      const data = JSON.parse(e.data);
      const currentCount = Object.keys(data).length;
      setProgress(data);
      if ((lastCount.current > 0 && currentCount === 0) || Object.values(data).includes(100)) {
        fetchDBs();
      }
      lastCount.current = currentCount;
    });
    return () => es.close();
  }, []);

  const runBlast = async () => {
    if (!query.trim() || !selectedDb) return alert("Selecciona DB y pega secuencia.");
    setIsSearching(true);
    setResults(null);
    try {
      const res = await fetch(`/api/blast/run?query=${encodeURIComponent(query)}&db_name=${selectedDb}`, {method:'POST'});
      const d = await res.json();
      setResults(d.results);
    } finally { setIsSearching(false); }
  };

  const activeDbName = Object.keys(progress)[0];
  const isAnyDownloading = activeDbName !== undefined;

  return (
    <div className="blast-wrapper">
      <section className="card">
        <h3>🚀 Búsqueda BLASTp</h3>
        <select className="input-select" value={selectedDb} onChange={e => setSelectedDb(e.target.value)}>
          <option value="">-- Elige DB local --</option>
          {databases.filter(db => db.is_local).map(db => (
            <option key={db.name} value={db.name}>{db.name}</option>
          ))}
        </select>
        <textarea className="input-textarea" rows={6} value={query} onChange={e => setQuery(e.target.value.toUpperCase())} placeholder="FASTA..." />
        <button className="btn-primary" onClick={runBlast} disabled={isSearching || isAnyDownloading}>
          {isSearching ? "🔍 Buscando..." : "Lanzar BLAST"}
        </button>
      </section>
      {results && <section className="card"><pre className="bio-output console">{results}</pre></section>}
      <button className="btn-outline" onClick={() => setShowManager(!showManager)}>Gestión Bases de Datos</button>
      {showManager && (
        <div className="db-grid">
          {databases.map(db => {
            const p = progress[db.name];
            return (
              <div key={db.name} className={`db-item ${db.is_local ? 'is-local' : ''}`}>
                <div><strong>{db.name}</strong></div>
                <div className="db-action">
                  {db.is_local ? "✅" : p !== undefined ? (
                    <div className="download-control">
                      <span>{p}%</span>
                      <button className="btn-cancel" onClick={() => fetch(`/api/databases/cancel/${db.name}`, {method:'POST'})}>✖</button>
                    </div>
                  ) : <button className="btn-sm" disabled={isAnyDownloading} onClick={() => fetch(`/api/databases/download/${db.name}`, {method:'POST'})}>Descargar</button>}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};