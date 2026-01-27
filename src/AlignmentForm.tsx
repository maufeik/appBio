import { useState } from 'react';

interface Props {
  onAlign: (data: { seqA: string; seqB: string; type: 'global' | 'local' }) => void;
}

export const AlignmentForm = ({ onAlign }: Props) => {
  const [seqA, setSeqA] = useState('');
  const [seqB, setSeqB] = useState('');
  const [type, setType] = useState<'global' | 'local'>('global');

  const handleAlign = () => {
    if (seqA && seqB) {
      onAlign({ seqA, seqB, type });
    } else {
      alert("Por favor, introduce ambas secuencias");
    }
  };

export const AlignmentForm = () => {
  const [seqA, setSeqA] = useState('');
  const [seqB, setSeqB] = useState('');
  const [type, setType] = useState<'global' | 'local'>('global');


  const handleAlign = () => {

    console.log(`Alineando ${type}:`, { seqA, seqB });
    alert(`Iniciando alineamiento ${type} de las secuencias.`);
  };

  return (
    <div style={{ padding: '20px', border: '1px solid #ccc', borderRadius: '8px' }}>
      <h2>Alineamiento de Secuencias</h2>

      <div style={{ marginBottom: '10px' }}>
        <label>Secuencia A:</label><br />
        <textarea
          value={seqA}
          onChange={(e) => setSeqA(e.target.value.toUpperCase())}
          placeholder="Ej: MVLSPADKTN..."
          rows={4}
          style={{ width: '100%', fontFamily: 'monospace' }}
        />
      </div>

      <div style={{ marginBottom: '10px' }}>
        <label>Secuencia B:</label><br />
        <textarea
          value={seqB}
          onChange={(e) => setSeqB(e.target.value.toUpperCase())}
          placeholder="Ej: MVLSAADKGN..."
          rows={4}
          style={{ width: '100%', fontFamily: 'monospace' }}
        />
      </div>

      <div style={{ marginBottom: '20px' }}>
        <label>Tipo de Alineamiento: </label>
        <select value={type} onChange={(e) => setType(e.target.value as 'global' | 'local')}>
          <option value="global">Global (Needleman-Wunsch)</option>
          <option value="local">Local (Smith-Waterman)</option>
        </select>
      </div>

      <button onClick={handleAlign} style={{ padding: '10px 20px', cursor: 'pointer' }}>
        Alinear
      </button>
    </div>
  );
};