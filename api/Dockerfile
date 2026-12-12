# Pashe Thakbo API gateway (no model inside; calls the ml service over the compose network)
FROM python:3.14-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PIP_NO_CACHE_DIR=1
WORKDIR /app
COPY api/requirements.txt api/requirements-voice.txt api/
RUN pip install -r api/requirements.txt
# voice input (local faster-whisper, CPU): docker compose build --build-arg VOICE=1; mount the weights at WHISPER_DIR
ARG VOICE=0
RUN if [ "$VOICE" = "1" ]; then pip install -r api/requirements-voice.txt; fi
COPY api/*.py api/
# the same PII scrub as the classifier (stdlib only) and the offline library fallback
COPY ml/__init__.py ml/
COPY ml/train/__init__.py ml/train/preprocess.py ml/train/
COPY db/seed db/seed
RUN useradd -m app && chown -R app /app
USER app
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s CMD python -c "import urllib.request;urllib.request.urlopen('http://localhost:8080/api/health')"
# one worker: chat sessions live in this process's memory (a trailing comment would break the exec-form CMD)
CMD ["uvicorn", "api.main:app", "--host", "0.0.0.0", "--port", "8080", "--workers", "1"]
