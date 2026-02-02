import { useState } from 'react'
import { AlignmentForm } from './AlignmentForm.tsx'
import { performAlignment } from './alignmentEngine'
import { matrices } from './matrices'
import './App.css'

function App() {
  const [result, setResult] = useState<{alignedA: string, alignedB: string, score: number} | null>(null);

  return (
    <div className="container">
      <header>
        <h1>Sequence Alignment</h1>
        <p>Eines computacionals en bioinformàtica</p>
      </header>

      <main>
        <AlignmentForm onAlign={(data) => {
          const res = performAlignment(
            data.seqA,
            data.seqB,
            data.type,
            matrices[data.matrix],
            data.gapOpen,
            data.gapExtend
          );
          setResult(res);
        }} />

        {result && (
          <section className="results-area">
            <h3>Resultado del Alineamiento</h3>
            <p className="score-text"><strong>Puntuación Total:</strong> {result.score}</p>
            <div className="alignment-display">
              {/* Línea de la Secuencia A */}
              <div className="seq-line">
                <span className="seq-label">SEQ A:</span>
                {result.alignedA}
              </div>

              {/* Línea de coincidencia (barras rojas) */}
              <div className="match-line">
                <span className="seq-label"></span>
                {result.alignedA.split('').map((char, i) =>
                  char === result.alignedB[i] ? '|' : ' '
                ).join('')}
              </div>

              {/* Línea de la Secuencia B */}
              <div className="seq-line">
                <span className="seq-label">SEQ B:</span>
                {result.alignedB}
              </div>
            </div>
          </section>
        )}
      </main>

      <footer>
        <p>Curs 2025-2026 - INS Provençana</p>
      </footer>
    </div>
  )
}

export default App