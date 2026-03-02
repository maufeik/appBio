import os
import time
import subprocess
from fastapi import APIRouter
from Bio import AlignIO
from config import QUERIES_PATH

router = APIRouter(prefix="/api/msa", tags=["MSA"])

@router.post("/run")
async def run_msa(fasta_content: str):
    t = int(time.time())
    i, o = os.path.join(QUERIES_PATH, f"i{t}.fa"), os.path.join(QUERIES_PATH, f"o{t}.aln")
    with open(i, "w") as f: f.write(fasta_content)
    try:
        subprocess.run(["clustalo", "-i", i, "-o", o, "--outfmt=clu", "--force"], check=True)
        return {"raw_alignment": str(AlignIO.read(o, "clustal"))}
    except Exception as e:
        return {"results": f"Error: {str(e)}"}
    finally:
        for f in [i, o]:
            if os.path.exists(f): os.remove(f)