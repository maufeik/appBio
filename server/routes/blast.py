import os
import time
import subprocess
from fastapi import APIRouter
from config import QUERIES_PATH, DATA_PATH

router = APIRouter(prefix="/api/blast", tags=["BLAST"])

@router.post("/run")
async def run_blast(query: str, db_name: str):
    q_file = os.path.join(QUERIES_PATH, f"q_{int(time.time())}.fasta")
    with open(q_file, "w") as f: f.write(query)
    try:
        db_path = os.path.join(DATA_PATH, db_name, db_name)
        res = subprocess.run(["blastp", "-query", q_file, "-db", db_path, "-outfmt", "0"],
                             capture_output=True, text=True)
        return {"results": res.stdout if res.returncode == 0 else res.stderr}
    finally:
        if os.path.exists(q_file): os.remove(q_file)