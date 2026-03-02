import { useState } from 'react';

export const MultipleAlignment = () => {
  const [fasta, setFasta] = useState('');
  const [results, setResults] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleRunMSA = async () => {
    if (!fasta.includes('>')) return alert("Introduce al menos 2 secuencias en formato FASTA.");
    setLoading(true);
    setResults(null);
    try {
      const res = await fetch(`/api/msa/run?fasta_content=${encodeURIComponent(fasta)}`, { method: 'POST' });
      const data = await res.json();
      setResults(data.raw_alignment || data.results);
    } catch (e) {
      alert("Error en el alineamiento. Comprueba el formato de las secuencias.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="msa-wrapper">
      <section className="card">
        <h3>🧬 Multialineamiento (Clustal Omega)</h3>
        <p className="help-text">Pega varias proteínas en formato FASTA para ver su conservación.</p>
        <textarea
          className="input-textarea"
          rows={10}
          value={fasta}
          onChange={e => setFasta(e.target.value)}
          placeholder={">Seq1\nMV...\n>Seq2\nMV..."}
        />
        <button className="btn-primary" onClick={handleRunMSA} disabled={loading}>
          {loading ? "🧬 Alineando..." : "Ejecutar Clustal Omega"}
        </button>
      </section>

      {results && (
        <section className="card results-card">
          <pre className="bio-output console">{results}</pre>
        </section>
      )}
    </div>
  );
};