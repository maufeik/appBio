import { useState, useEffect } from 'react';
import { getProtein } from './uniprot';
import { matrices, defaultGapValues } from './matrices';
import '../styles/AlignmentForm.css';

interface AlignmentOptions {
  seqA: string;
  seqB: string;
  type: 'global' | 'local';
  matrix: string;
  gapOpen: number;
  gapExtend: number;
}

interface Props {
  onAlign: (data: AlignmentOptions) => void;
}

export const AlignmentForm = ({ onAlign }: Props) => {
  const [seqA, setSeqA] = useState('');
  const [seqB, setSeqB] = useState('');
  const [idA, setIdA] = useState('');
  const [idB, setIdB] = useState('');
  const [type, setType] = useState<'global' | 'local'>('global');
  const [matrix, setMatrix] = useState('BLOSUM62');
  const [gapOpen, setGapOpen] = useState(11);
  const [gapExtend, setGapExtend] = useState(1);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const recommended = defaultGapValues[matrix] || defaultGapValues["default"];
    setGapOpen(recommended.open);
    setGapExtend(recommended.extend);
  }, [matrix]);

  const fetchFromUniProt = async (id: string, target: 'A' | 'B') => {
    setError(null);
    if (!id) {
      setError("Por favor, introduce un ID de UniProt (ej: P01308)");
      return;
    }
    try {
      const sequence = await getProtein(id);
      if (target === 'A') setSeqA(sequence);
      else setSeqB(sequence);
    } catch (err) {
      setError(`No se pudo cargar la proteína ${id}. Verifica el ID.`);
    }
  };

  const handleAlign = () => {
    setError(null);
    if (seqA && seqB) {
      onAlign({ seqA, seqB, type, matrix, gapOpen, gapExtend });
    } else {
      setError("Error: Debes introducir o cargar ambas secuencias para realizar el alineamiento.");
    }
  };

  return (
    <div className="form-container">
      <h2 className="form-title">Configuración del Alineamiento</h2>

      {error && (
        <div className="error-banner">
          ⚠️ {error}
        </div>
      )}

      <div className="input-group">
        <div className="input-header">
          <label><strong>Secuencia A:</strong></label>
          <div className="uniprot-controls">
            <input
              className="uniprot-input"
              placeholder="ID UniProt"
              value={idA}
              onChange={(e) => setIdA(e.target.value)}
            />
            <button className="btn-load" onClick={() => fetchFromUniProt(idA, 'A')} type="button">
              Cargar A
            </button>
          </div>
        </div>
        <textarea
          className="sequence-textarea"
          value={seqA}
          onChange={(e) => setSeqA(e.target.value.toUpperCase())}
          placeholder="Secuencia de aminoácidos..."
          rows={4}
        />
      </div>

      <div className="input-group">
        <div className="input-header">
          <label><strong>Secuencia B:</strong></label>
          <div className="uniprot-controls">
            <input
              className="uniprot-input"
              placeholder="ID UniProt"
              value={idB}
              onChange={(e) => setIdB(e.target.value)}
            />
            <button className="btn-load" onClick={() => fetchFromUniProt(idB, 'B')} type="button">
              Cargar B
            </button>
          </div>
        </div>
        <textarea
          className="sequence-textarea"
          value={seqB}
          onChange={(e) => setSeqB(e.target.value.toUpperCase())}
          placeholder="Secuencia de aminoácidos..."
          rows={4}
        />
      </div>

      <div className="options-grid">
        <div className="option-item">
          <label>Tipo de Alineamiento:</label>
          <select className="select-field" value={type} onChange={(e) => setType(e.target.value as 'global' | 'local')}>
            <option value="global">Global (Needleman-Wunsch)</option>
            <option value="local">Local (Smith-Waterman)</option>
          </select>
        </div>

        <div className="option-item">
          <label>Matriz de sustitución:</label>
          <select className="select-field" value={matrix} onChange={(e) => setMatrix(e.target.value)}>
            {Object.keys(matrices).sort().map((matrixName) => (
              <option key={matrixName} value={matrixName}>{matrixName}</option>
            ))}
          </select>
        </div>

        <div className="option-item">
          <label>Gap Open Penalty:</label>
          <input className="number-field" type="number" value={gapOpen} onChange={(e) => setGapOpen(Number(e.target.value))} />
        </div>

        <div className="option-item">
          <label>Gap Extend Penalty:</label>
          <input className="number-field" type="number" value={gapExtend} onChange={(e) => setGapExtend(Number(e.target.value))} />
        </div>
      </div>

      <div className="btn-align-container">
        <button className="btn-align-main" onClick={handleAlign}>
          Alinear Secuencias
        </button>
      </div>
    </div>
  );
};