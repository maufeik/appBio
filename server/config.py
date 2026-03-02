import os

BASE_DIR = os.getcwd()
DATA_PATH = os.path.join(BASE_DIR, "data")
QUERIES_PATH = os.path.join(BASE_DIR, "queries")

os.makedirs(DATA_PATH, exist_ok=True)
os.makedirs(QUERIES_PATH, exist_ok=True)

download_progress = {}
cancel_events = {}