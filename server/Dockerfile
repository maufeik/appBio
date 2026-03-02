FROM python:3.11-slim

# Instalación de ncbi-blast+ y clustalw
RUN apt-get update && apt-get install -y \
    ncbi-blast+ \
    clustalw \
    curl \
    && curl -LsSf https://astral.sh/uv/install.sh | sh \
    && rm -rf /var/lib/apt/lists/*

ENV PATH="/root/.local/bin/:$PATH"

WORKDIR /app

# Gestión de dependencias con uv
COPY pyproject.toml uv.lock ./
RUN uv sync --frozen --no-dev

COPY . .

EXPOSE 8000

# Comando para iniciar la API en el puerto 8000
CMD ["uv", "run", "uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]