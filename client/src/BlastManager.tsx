import { useState, useEffect } from 'react';

export const BlastManager = () => {
  const [databases, setDatabases] = useState<any[]>([]);
  const [selectedDb, setSelectedDb] = useState('');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<string | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [showDbManager, setShowDbManager] = useState(false);
  const [progress, setProgress] = useState<Record<string, any>>({});

  const API_URL = "http://localhost:8000/api";

  const fetchDBs = async () => {
    const res = await fetch(`${API_URL}/databases`);
    const data = await res.json();
    setDatabases(data);
    if (!selectedDb) {
      const firstLocal = data.find((d: any) => d.is_local);
      if (firstLocal) setSelectedDb(firstLocal.name);
    }
  };

  useEffect(() => {
    fetchDBs();
    const es = new EventSource(`${API_URL}/downloads/stream`);
    es.addEventListener('update', (e: any) => {
      const data = JSON.parse(e.data);
      setProgress(data);
      if (Object.values(data).includes(100)) fetchDBs();
    });
    return () => es.close();
  }, []);

  const handleRunBlast = async () => {
    if (!query || !selectedDb) return alert("Falta secuencia o base de datos");
    setIsSearching(true);
    setResults(null);
    try {
      const res = await fetch(`${API_URL}/blast/run?query=${encodeURIComponent(query)}&db_name=${selectedDb}`, { method: 'POST' });
      const data = await res.json();
      setResults(data.results);
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <div className="blast-container-view">
      <section className="search-box-card">
        <h3>🔍 Buscador BLASTp (Motor Docker Local)</h3>

        <div className="input-group">
          <label>Base de Datos Local:</label>
          <select className="select-field" value={selectedDb} onChange={e => setSelectedDb(e.target.value)}>
            <option value="">Selecciona una base descargada...</option>
            {databases.filter(db => db.is_local).map(db => (
              <option key={db.name} value={db.name}>{db.name}</option>
            ))}
          </select>
        </div>

        <div className="input-group">
          <label>Secuencia de Proteína:</label>
          <textarea
            className="sequence-textarea"
            rows={5}
            value={query}
            onChange={e => setQuery(e.target.value.toUpperCase())}
            placeholder="Introduce secuencia FASTA..."
          />
        </div>

        <button className="btn-align-main" onClick={handleRunBlast} disabled={isSearching}>
          {isSearching ? "Calculando Alineamiento en Docker..." : "Ejecutar BLAST Local"}
        </button>
      </section>

      {results && (
        <section className="results-area">
          <h3>Resultados del Servidor</h3>
          <pre className="blast-raw-output">{results}</pre>
        </section>
      )}

      <div className="manager-toggle-container">
        <button className="toggle-btn" onClick={() => setShowDbManager(!showDbManager)}>
          {showDbManager ? "▲ Ocultar Gestor de Bases de Datos" : "▼ Descargar / Administrar Bases de Datos"}
        </button>
      </div>

      {showDbManager && (
        <div className="db-list-compact">
          {databases.map(db => (
            <div key={db.name} className="db-card-mini">
              <div className="mini-info">
                <strong>{db.name}</strong>
                <span>{db.description}</span>
              </div>
              <div className="mini-actions">
                {db.is_local ? <span className="badge-local">Descargada</span> : (
                  progress[db.name] ? <span>{progress[db.name]}%</span> :
                  <button className="btn-download-mini" onClick={() => fetch(`${API_URL}/databases/download/${db.name}`, {method:'POST'})}>Descargar</button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};