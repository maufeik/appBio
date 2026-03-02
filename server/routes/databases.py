import os
import json
import asyncio
import requests
import tarfile
import threading
import shutil
import time
from fastapi import APIRouter, BackgroundTasks, HTTPException
from google.cloud import storage
from sse_starlette.sse import EventSourceResponse
from config import DATA_PATH, download_progress, cancel_events

router = APIRouter(prefix="/api/databases", tags=["Databases"])

# Extensiones de archivos de índice de BLAST (proteínas y nucleótidos)
BLAST_EXTENSIONS = {".pin", ".nin", ".pal", ".nal", ".phr", ".nhr", ".psq", ".nsq"}


def check_db_files_exist(db_dir: str) -> bool:
    """
    Busca de forma recursiva cualquier archivo que termine en una extensión válida de BLAST.
    Esto soluciona el problema de los nombres segmentados (db.00.pin) y las subcarpetas.
    """
    if not os.path.exists(db_dir):
        return False

    for root, dirs, files in os.walk(db_dir):
        if any(os.path.splitext(f)[1] in BLAST_EXTENSIONS for f in files):
            return True
    return False


@router.get("/")
async def get_databases():
    try:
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
                is_local = check_db_files_exist(db_dir)

                db_list.append({
                    "name": name,
                    "description": info.get("description", ""),
                    "is_local": is_local
                })
        return db_list
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/stream")
async def stream_progress():
    async def event_generator():
        while True:
            yield {"event": "update", "data": json.dumps(download_progress)}
            await asyncio.sleep(0.8)

    return EventSourceResponse(event_generator())


@router.post("/download/{db_name}")
async def start_download(db_name: str, background_tasks: BackgroundTasks):
    if db_name in download_progress:
        raise HTTPException(status_code=400, detail="Ya hay una descarga activa para esta base de datos.")
    cancel_events[db_name] = threading.Event()
    download_progress[db_name] = 0
    background_tasks.add_task(run_real_download, db_name)
    return {"status": "started"}


@router.post("/cancel/{db_name}")
async def cancel_download(db_name: str):
    if db_name in cancel_events:
        cancel_events[db_name].set()
        return {"status": "cancelling"}
    return {"status": "not_running"}


def run_real_download(db_name: str):
    db_dir = os.path.join(DATA_PATH, db_name)
    success = False
    try:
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
            if db_name in cancel_events and cancel_events[db_name].is_set():
                return

            file_name = file_path.split('/')[-1]
            download_progress[db_name] = int((index / len(files)) * 100)

            file_url = f"https://storage.googleapis.com/blast-db/{latest}/{file_name}"
            local_file = os.path.join(db_dir, file_name)

            with requests.get(file_url, stream=True) as r:
                r.raise_for_status()
                with open(local_file, 'wb') as f:
                    for chunk in r.iter_content(chunk_size=8192):
                        f.write(chunk)

            if file_name.endswith(".tar.gz"):
                with tarfile.open(local_file, "r:gz") as tar:
                    tar.extractall(path=db_dir)
                os.remove(local_file)

        success = True
        download_progress[db_name] = 100
    except Exception as e:
        print(f"Error en la descarga de {db_name}: {e}")
    finally:
        time.sleep(1)
        if db_name in download_progress: del download_progress[db_name]
        if db_name in cancel_events: del cancel_events[db_name]
        if not success and os.path.exists(db_dir):
            shutil.rmtree(db_dir)