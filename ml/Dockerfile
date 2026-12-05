# CPU-only inference image for the Pashe Thakbo classifier
FROM python:3.14-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PIP_NO_CACHE_DIR=1 HF_HOME=/opt/hf TORCH_THREADS=2
RUN apt-get update && apt-get install -y --no-install-recommends git && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY ml/requirements.txt ml/requirements.txt
RUN pip install -r ml/requirements.txt
COPY ml/__init__.py ml/app.py ml/
COPY ml/train/__init__.py ml/train/preprocess.py ml/train/
COPY ml/model ml/model
COPY ml/bake_translit.py ml/bake_translit.py
# Bake the transliterator in only when the served model reads text_bn (no download at request time)
RUN python ml/bake_translit.py
RUN useradd -m app && mkdir -p /opt/hf && chown -R app /app /opt/hf
USER app
EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=5s CMD python -c "import urllib.request;urllib.request.urlopen('http://localhost:8000/health')"
CMD ["uvicorn", "ml.app:app", "--host", "0.0.0.0", "--port", "8000", "--workers", "1"]
