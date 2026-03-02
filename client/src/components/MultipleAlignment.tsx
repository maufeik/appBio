import { useState } from 'react';

export const MultipleAlignment = () => {
  const [fasta, setFasta] = useState('');
  const [results, setResults] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleRunMSA = async () => {
    if (!fasta.includes('>')) return alert("Formato FASTA inválido.");
    setLoading(true);
    try {
      const res = await fetch('/api/msa/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fasta_content: fasta })
      });
      const data = await res.json();
      setResults(data.raw_alignment || data.results);
    } finally { setLoading(false); }
  };

  return (
    <div className="msa-wrapper">
      <section className="form-container">
        <h3>🧬 Multialineamiento (ClustalW)</h3>
        <textarea
          className="sequence-textarea"
          rows={10}
          value={fasta}
          onChange={e => setFasta(e.target.value)}
          placeholder={">Secuencia1\nMV...\n>Secuencia2\nMV..."}
        />
        <button className="btn-align-main" onClick={handleRunMSA} disabled={loading}>
          {loading ? "🧬 Alineando..." : "Ejecutar ClustalW"}
        </button>
      </section>
      {results && <pre className="bio-output">{results}</pre>}
    </div>
  );
};