import os
import time
import subprocess
from fastapi import APIRouter
from pydantic import BaseModel
from Bio import AlignIO
from config import QUERIES_PATH

router = APIRouter(prefix="/api/msa", tags=["MSA"])

# Modelo para recibir la secuencia FASTA múltiple mediante JSON POST
class MSARequest(BaseModel):
    fasta_content: str


@router.post("/run")
async def run_msa(request: MSARequest):
    t = int(time.time())
    # Definimos archivos de entrada y salida temporales
    i, o = os.path.join(QUERIES_PATH, f"i{t}.fa"), os.path.join(QUERIES_PATH, f"o{t}.aln")

    with open(i, "w") as f:
        f.write(request.fasta_content)

    try:
        # Ejecución del binario ClustalW
        subprocess.run([
            "clustalw",
            f"-infile={i}",
            f"-outfile={o}",
            "-output=CLUSTAL",
            "-quiet"
        ], check=True)

        return {"raw_alignment": str(AlignIO.read(o, "clustal"))}
    except Exception as e:
        return {"results": f"Error en ClustalW: {str(e)}"}
    finally:
        # Limpieza de archivos temporales generados en el servidor
        for f in [i, o]:
            if os.path.exists(f):
                os.remove(f)