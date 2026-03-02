import { useState } from 'react'
import * as Comlink from 'comlink';
import { AlignmentForm } from './AlignmentForm'
import { BlastManager } from './BlastManager'
import { MultipleAlignment } from './MultipleAlignment'
import { matrices } from './matrices'
import '../styles/App.css'
import type { performAlignment } from './alignmentEngine';

// El worker ahora se busca en la misma carpeta components
const workerInstance = new Worker(new URL('./alignment.worker.ts', import.meta.url), { type: 'module' });
const alignmentWorker = Comlink.wrap<typeof performAlignment>(workerInstance);

function App() {
  const [view, setView] = useState<'alignment' | 'blast' | 'msa'>('alignment');
  const [result, setResult] = useState<any>(null);
  const [isAligning, setIsAligning] = useState(false);

  // Función para coordinar el cálculo del alineamiento en el worker
  const handleAlign = async (data: any) => {
    setIsAligning(true);
    setResult(null);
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
      console.error("Error en el cálculo:", error);
    } finally {
      setIsAligning(false);
    }
  };

  return (
    <div className="container">
      <header className="main-header">
        <h1>ECB-2602</h1>
        <nav className="navbar">
          <button className={view === 'alignment' ? 'nav-link active' : 'nav-link'} onClick={() => setView('alignment')}>Matrices</button>
          <button className={view === 'blast' ? 'nav-link active' : 'nav-link'} onClick={() => setView('blast')}>BLAST</button>
          <button className={view === 'msa' ? 'nav-link active' : 'nav-link'} onClick={() => setView('msa')}>ClustalW</button>
        </nav>
      </header>

      <main className="content-area">
        {view === 'alignment' && (
          <>
            <AlignmentForm onAlign={handleAlign} />
            {isAligning && <div className="loader">Calculando </div>}
            {result && !isAligning && (
              <section className="card results-card">
                <h3>Resultado del Alineamiento</h3>
                <p><strong>Score:</strong> {result.score}</p>
                <pre className="bio-output">
                  {result.alignedA}<br/>
                  {result.alignedA.split('').map((char: string, i: number) =>
                    (char === result.alignedB[i] && char !== '-') ? '|' : ' '
                  ).join('')}<br/>
                  {result.alignedB}
                </pre>
              </section>
            )}
          </>
        )}
        {view === 'blast' && <BlastManager />}
        {view === 'msa' && <MultipleAlignment />}
      </main>
      <footer className="footer">
        <p>Developed for MauFeik</p>
      </footer>
    </div>
  )
}

export default App