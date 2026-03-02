import os
import time
import subprocess
from fastapi import APIRouter
from pydantic import BaseModel
from config import QUERIES_PATH, DATA_PATH

router = APIRouter(prefix="/api/blast", tags=["BLAST"])

# Modelo para recibir datos mediante JSON POST
class BlastRequest(BaseModel):
    query: str
    db_name: str

@router.post("/run")
async def run_blast(request: BlastRequest):
    # Generamos un nombre único para el archivo temporal de la consulta
    q_file = os.path.join(QUERIES_PATH, f"q_{int(time.time())}.fasta")

    with open(q_file, "w") as f:
        f.write(request.query)

    try:
        # Definimos la ruta de la base de datos local en Azure
        db_path = os.path.join(DATA_PATH, request.db_name, request.db_name)

        # Ejecución del binario blastp instalado en el contenedor
        res = subprocess.run(
            ["blastp", "-query", q_file, "-db", db_path, "-outfmt", "0"],
            capture_output=True,
            text=True
        )
        return {"results": res.stdout if res.returncode == 0 else res.stderr}
    finally:
        # Siempre eliminamos el archivo temporal al finalizar
        if os.path.exists(q_file):
            os.remove(q_file)