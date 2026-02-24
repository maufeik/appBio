import asyncio
import json
import os
import tarfile
import requests
import subprocess
import time
import docker
import docker.errors
from fastapi import FastAPI, BackgroundTasks, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from google.cloud import storage
from sse_starlette.sse import EventSourceResponse

app = FastAPI(docs_url="/api/docs", openapi_url="/api/openapi.json")

# Configuración de CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Rutas locales en el sistema (WSL)
BASE_DIR = os.getcwd()
DATA_PATH = os.path.join(BASE_DIR, "data")
QUERIES_PATH = os.path.join(BASE_DIR, "queries")

for d in [DATA_PATH, QUERIES_PATH]:
    os.makedirs(d, exist_ok=True)

# --- INICIALIZACIÓN DE DOCKER ---
blast_container = None
try:
    client = docker.from_env()
    try:
        # Intentar recuperar el contenedor si ya existe
        blast_container = client.containers.get("blast_service")
        if blast_container.status != "running":
            blast_container.start()
    except docker.errors.NotFound:
        print("Instanciando el contenedor ncbi/blast por primera vez...")
        # Si no existe, lo creamos mapeando las carpetas de datos y consultas
        blast_container = client.containers.run(
            "ncbi/blast",
            "tail -f /dev/null",
            name="blast_service",
            detach=True,
            volumes={
                DATA_PATH: {'bind': '/blast/blastdb', 'mode': 'rw'},
                QUERIES_PATH: {'bind': '/blast/queries', 'mode': 'rw'}
            }
        )
except Exception as e:
    print(f"⚠️ Error al conectar con Docker: {e}")
    print("Asegúrate de ejecutar el servidor desde la terminal de WSL (Ubuntu).")

# Diccionario para el progreso de descargas
download_progress = {}


@app.get("/api/databases")
async def get_databases():
    try:
        # Conexión anónima a Google Cloud Storage para metadatos
        storage_client = storage.Client.create_anonymous_client()
        bucket = storage_client.bucket("blast-db")
        latest = bucket.blob("latest-dir").download_as_bytes().decode("utf-8").strip()
        metadata_blob = bucket.blob(f"{latest}/blastdb-metadata-1-1.json")
        data = json.loads(metadata_blob.download_as_bytes())

        db_list = []
        items = data if isinstance(data, list) else data.get("databases", data).values()

        for info in items:
            if isinstance(info, dict) and "dbname" in info:
                name = info.get("dbname")
                db_dir = os.path.join(DATA_PATH, name)
                # Verifica si la DB está descargada localmente
                is_local = any(os.path.exists(os.path.join(db_dir, f"{name}.{ext}"))
                               for ext in ["pin", "nin", "pal", "nal"])

                db_list.append({
                    "name": name,
                    "description": info.get("description", "Sin descripción"),
                    "file_count": len(info.get("files", [])),
                    "is_local": is_local
                })
        return db_list
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/downloads/stream")
async def stream_progress():
    async def event_generator():
        while True:
            yield {"event": "update", "data": json.dumps(download_progress)}
            await asyncio.sleep(0.5)

    return EventSourceResponse(event_generator())


@app.post("/api/databases/download/{db_name}")
async def start_download(db_name: str, background_tasks: BackgroundTasks):
    if db_name in download_progress:
        return {"message": "Ya está en proceso"}
    download_progress[db_name] = "waiting"
    background_tasks.add_task(run_real_download, db_name)
    return {"status": "queued"}


def run_real_download(db_name: str):
    """Tarea en segundo plano para descargar archivos"""
    try:
        download_progress[db_name] = 0
        db_dir = os.path.join(DATA_PATH, db_name)
        os.makedirs(db_dir, exist_ok=True)

        storage_client = storage.Client.create_anonymous_client()
        bucket = storage_client.bucket("blast-db")
        latest = bucket.blob("latest-dir").download_as_bytes().decode("utf-8").strip()
        metadata_blob = bucket.blob(f"{latest}/blastdb-metadata-1-1.json")
        data = json.loads(metadata_blob.download_as_bytes())
        items = data if isinstance(data, list) else data.get("databases", data).values()
        db_info = next((info for info in items if info.get("dbname") == db_name), None)

        if not db_info: return

        files = db_info.get("files", [])
        for index, file_path in enumerate(files):
            download_progress[db_name] = int((index / len(files)) * 100)
            file_name = file_path.split('/')[-1]
            file_url = f"https://storage.googleapis.com/blast-db/{latest}/{file_name}"
            local_file = os.path.join(db_dir, file_name)

            with requests.get(file_url, stream=True) as r:
                r.raise_for_status()
                with open(local_file, 'wb') as f:
                    for chunk in r.iter_content(chunk_size=8192): f.write(chunk)

            if file_name.endswith(".tar.gz"):
                with tarfile.open(local_file, "r:gz") as tar: tar.extractall(path=db_dir)
                os.remove(local_file)

        download_progress[db_name] = 100
        time.sleep(1)
    except Exception as e:
        print(f"Error en descarga: {e}")
        download_progress[db_name] = "error"
    finally:
        if db_name in download_progress: del download_progress[db_name]


@app.post("/api/blast/run")
async def run_blast(query: str, db_name: str):
    """Ejecuta el comando blastp dentro de Docker"""
    if blast_container is None:
        raise HTTPException(status_code=500, detail="El motor Docker no está conectado.")

    query_filename = f"query_{int(time.time())}.fasta"
    local_query_path = os.path.join(QUERIES_PATH, query_filename)

    # Guardar secuencia temporal
    with open(local_query_path, "w") as f:
        f.write(query)

    try:
        # Rutas mapeadas dentro del contenedor
        container_query = f"/blast/queries/{query_filename}"
        container_db = f"/blast/blastdb/{db_name}/{db_name}"

        # Ejecutar comando blastp (formato outfmt 0 para vista clásica)
        command = f"blastp -query {container_query} -db {container_db} -outfmt 0"
        exec_result = blast_container.exec_run(command)

        output = exec_result.output.decode("utf-8")

        if exec_result.exit_code != 0:
            return {"results": f"Error de motor BLAST: {output}"}

        return {"results": output}

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        if os.path.exists(local_query_path):
            os.remove(local_query_path)

