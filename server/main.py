import asyncio
import json
import os
import tarfile
import requests
from fastapi import FastAPI, BackgroundTasks, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from google.cloud import storage
from sse_starlette.sse import EventSourceResponse
app = FastAPI(docs_url="/api/docs", openapi_url="/api/openapi.json")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DATA_PATH = os.path.join(os.getcwd(), "data")
os.makedirs(DATA_PATH, exist_ok=True)

download_progress = {}
@app.get("/api/databases")
async def get_databases():
    try:
        client = storage.Client.create_anonymous_client()
        bucket = client.bucket("blast-db")
        latest = bucket.blob("latest-dir").download_as_bytes().decode("utf-8").strip()
        metadata_blob = bucket.blob(f"{latest}/blastdb-metadata-1-1.json")
        data = json.loads(metadata_blob.download_as_bytes())

        db_list = []
        items = data if isinstance(data, list) else data.get("databases", data).values()

        for info in items:
            if isinstance(info, dict) and "dbname" in info:
                name = info.get("dbname")
                is_local = any(os.path.exists(os.path.join(DATA_PATH, f"{name}.{ext}"))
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
            yield {
                "event": "update",
                "data": json.dumps(download_progress)
            }
            await asyncio.sleep(0.5)

    return EventSourceResponse(event_generator())

@app.post("/api/databases/download/{db_name}")
async def start_download(db_name: str, background_tasks: BackgroundTasks):
    if db_name in download_progress:
        return {"message": "Ya está en la cola o descargándose"}

    download_progress[db_name] = "waiting"
    background_tasks.add_task(run_real_download, db_name)
    return {"status": "queued", "db": db_name}


async def run_real_download(db_name: str):
    try:
        download_progress[db_name] = 0

        client = storage.Client.create_anonymous_client()
        bucket = client.bucket("blast-db")
        latest = bucket.blob("latest-dir").download_as_bytes().decode("utf-8").strip()

        metadata_blob = bucket.blob(f"{latest}/blastdb-metadata-1-1.json")
        data = json.loads(metadata_blob.download_as_bytes())
        items = data if isinstance(data, list) else data.get("databases", data).values()
        db_info = next((info for info in items if info.get("dbname") == db_name), None)

        if not db_info:
            download_progress[db_name] = "error"
            return

        files = db_info.get("files", [])
        total_files = len(files)

        for index, file_path in enumerate(files):
            download_progress[db_name] = int((index / total_files) * 100)

            file_name = file_path.split('/')[-1]
            file_url = f"https://storage.googleapis.com/blast-db/{latest}/{file_name}"
            temp_file = os.path.join(DATA_PATH, file_name)

            with requests.get(file_url, stream=True) as r:
                r.raise_for_status()
                with open(temp_file, 'wb') as f:
                    for chunk in r.iter_content(chunk_size=8192):
                        f.write(chunk)

            if file_name.endswith(".tar.gz"):
                with tarfile.open(temp_file, "r:gz") as tar:
                    tar.extractall(path=DATA_PATH)
                os.remove(temp_file)

        download_progress[db_name] = 100
        await asyncio.sleep(1)

    except Exception as e:
        print(f"Error descargando {db_name}: {e}")
    finally:
        if db_name in download_progress:
            del download_progress[db_name]