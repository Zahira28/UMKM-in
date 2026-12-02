FROM python:3.11-slim
WORKDIR /service
ENV PYTHONUNBUFFERED=1 OMP_NUM_THREADS=2 U2NET_HOME=/models STORAGE_DIR=/service/storage
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY app app
RUN mkdir -p /models /service/storage
EXPOSE 8000
# start_period panjang: model diunduh saat start pertama
HEALTHCHECK --interval=30s --timeout=5s --start-period=120s --retries=3 \
  CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/health')"
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--workers", "1"]
