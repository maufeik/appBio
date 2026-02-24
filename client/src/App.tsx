import { useState } from 'react'
import * as Comlink from 'comlink';
import { AlignmentForm } from './AlignmentForm.tsx'
import { BlastManager } from './BlastManager.tsx'
import { matrices } from './matrices'
import './App.css'
import type { performAlignment } from './alignmentEngine';

const workerInstance = new Worker(new URL('./alignment.worker.ts', import.meta.url), {
  type: 'module'
});
const alignmentWorker = Comlink.wrap<typeof performAlignment>(workerInstance);

function App() {
  const [view, setView] = useState<'alignment' | 'blast'>('alignment');
  const [result, setResult] = useState<{alignedA: string, alignedB: string, score: number} | null>(null);
  const [isAligning, setIsAligning] = useState(false);

  const handleAlign = async (data: any) => {
    setIsAligning(true);
    try {
      const res = await alignmentWorker(
        data.seqA,
        data.seqB,
        data.type,
        matrices[data.matrix],
        data.gapOpen,
        data.gapExtend
      );
      setResult(res);
    } catch (error) {
      console.error("Error en el alineamiento:", error);
    } finally {
      setIsAligning(false);
    }
  };

  return (
    <div className="container">
      <header>
        <h1>Bioinformatics Toolset</h1>
        <p>Eines computacionals en bioinformàtica</p>
      </header>

      <nav className="navbar">
        <button
          className={view === 'alignment' ? 'nav-btn active' : 'nav-btn'}
          onClick={() => setView('alignment')}
        >
          Alineamiento de Matrices
        </button>
        <button
          className={view === 'blast' ? 'nav-btn active' : 'nav-btn'}
          onClick={() => setView('blast')}
        >
          Bases de Datos BLAST
        </button>
      </nav>

      <main>
        {view === 'alignment' ? (
          <>
            <AlignmentForm onAlign={handleAlign} />

            {isAligning && (
              <div className="progress-container">
                <p className="loading-text">Calculando alineamiento en segundo plano...</p>
                <div className="progress-bar">
                  <div className="progress-fill"></div>
                </div>
              </div>
            )}

            {result && !isAligning && (
              <section className="results-area">
                <h3>Resultado del Alineamiento</h3>
                <p className="score-text"><strong>Puntuación Total:</strong> {result.score}</p>
                <div className="alignment-display">
                   <div className="seq-line">
                    <span className="seq-label">SEQ A:</span>
                    {result.alignedA}
                  </div>
                  <div className="match-line">
                    <span className="seq-label"></span>
                    {result.alignedA.split('').map((char, i) =>
                      (char === result.alignedB[i] && char !== '-') ? '|' : ' '
                    ).join('')}
                  </div>
                  <div className="seq-line">
                    <span className="seq-label">SEQ B:</span>
                    {result.alignedB}
                  </div>
                </div>
              </section>
            )}
          </>
        ) : (
          <BlastManager />
        )}
      </main>

      <footer>
        <p>Curs 2025-2026 - INS Provençana</p>
      </footer>
    </div>
  )
}

export default App;