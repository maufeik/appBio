import { useState } from 'react'
import { AlignmentForm } from './AlignmentForm.tsx'
import { getProtein } from './uniprot';
import './App.css'

function App() {
  const [result, setResult] = useState<string | null>(null);

  return (
    <div className="container">
      <header>
        <h1>Sequence Alignment</h1>
        <p>Eines computacionals en bioinformàtica</p>
      </header>

      <main>
        <AlignmentForm onAlign={(data) => {
          console.log("Datos recibidos:", data);
          setResult("Aquí aparecerá el alineamiento de aminoácidos...");
        }} />

        {/* Sección de resultados */}
        {result && (
          <section className="results-area">
            <h3>Resultado del Alineamiento</h3>
            <pre>{result}</pre>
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