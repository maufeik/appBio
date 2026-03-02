import os
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from config import BASE_DIR
from routes import databases, blast, msa

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(databases.router)
app.include_router(blast.router)
app.include_router(msa.router)

if os.path.exists(os.path.join(BASE_DIR, "dist")):
    app.mount("/assets", StaticFiles(directory=os.path.join(BASE_DIR, "dist/assets")), name="assets")
    @app.get("/{full_path:path}")
    async def serve_react(full_path: str):
        if not full_path.startswith("api"):
            return FileResponse(os.path.join(BASE_DIR, "dist/index.html"))
        raise HTTPException(status_code=404)