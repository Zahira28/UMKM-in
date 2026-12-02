import io
import json
import logging
import re
import shutil
import time
import uuid
from contextlib import asynccontextmanager
from threading import Lock

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.staticfiles import StaticFiles
from PIL import Image, ImageOps, UnidentifiedImageError

from .compositor import render_studio
from .config import JOB_TTL_MINUTES, MAX_PIXELS, MAX_UPLOAD, MODEL, STORAGE
from .enhancer import generate_studio_assets, get_session
from .schemas import ProcessResponse, Theme

STORAGE.mkdir(parents=True, exist_ok=True)
lock = Lock()
JOB_ID = re.compile(r'^[0-9a-f]{32}$')


def purge_expired():
    """Hapus folder job yang lebih tua dari JOB_TTL_MINUTES (0 = nonaktif)."""
    if JOB_TTL_MINUTES <= 0:
        return
    cutoff = time.time() - JOB_TTL_MINUTES * 60
    for folder in STORAGE.iterdir():
        if folder.is_dir() and JOB_ID.match(folder.name) and folder.stat().st_mtime < cutoff:
            shutil.rmtree(folder, ignore_errors=True)


@asynccontextmanager
async def lifespan(app):
    purge_expired()
    get_session(MODEL)  # muat model sekali saat start
    yield


app = FastAPI(title='UMKM-IN AI Photo Enhancer', lifespan=lifespan)
# Tanpa autentikasi: service ini hanya boleh dipanggil dari backend (jaringan internal).
app.mount('/assets', StaticFiles(directory=STORAGE), name='assets')


@app.get('/health')
def health():
    return {'status': 'ok', 'model': MODEL}


@app.post('/api/photo-enhancer/process', response_model=ProcessResponse)
def process(
    file: UploadFile = File(...),
    theme: Theme = Form('beige'),
    auto_align: bool = Form(True),
    include_preview: bool = Form(False),
):
    start = time.perf_counter()
    data = file.file.read(MAX_UPLOAD + 1)
    if len(data) > MAX_UPLOAD:
        raise HTTPException(413, 'File maksimal 10 MiB')
    try:
        with Image.open(io.BytesIO(data)) as im:
            if im.format not in {'JPEG', 'PNG', 'WEBP'}:
                raise HTTPException(415, 'Gunakan JPEG, PNG atau WEBP')
            if im.width * im.height > MAX_PIXELS:
                raise HTTPException(413, 'Resolusi maksimal 25 megapiksel')
            original = ImageOps.exif_transpose(im).convert('RGB')
    except (UnidentifiedImageError, OSError, Image.DecompressionBombError):
        raise HTTPException(422, 'Gambar tidak valid')

    if not lock.acquire(blocking=False):
        raise HTTPException(503, 'AI sedang sibuk, coba kembali')
    job = uuid.uuid4().hex
    folder = STORAGE / job
    try:
        purge_expired()
        product, mask, settings = generate_studio_assets(original, MODEL, theme, auto_align)
        folder.mkdir()
        original.save(folder / 'original.jpg', quality=95)
        product.save(folder / 'product.png')
        mask.save(folder / 'mask.png')
        (folder / 'settings.json').write_text(json.dumps(settings, indent=2))
        if include_preview:
            render_studio(product, settings).save(folder / 'preview.jpg', quality=95)
        base = f'/assets/{job}'
        return dict(
            success=True,
            job_id=job,
            assets=dict(
                original_url=base + '/original.jpg',
                product_url=base + '/product.png',
                mask_url=base + '/mask.png',
                preview_url=base + '/preview.jpg' if include_preview else None,
            ),
            settings=settings,
            total_time_s=round(time.perf_counter() - start, 3),
        )
    except ValueError as exc:
        shutil.rmtree(folder, ignore_errors=True)
        raise HTTPException(422, str(exc))
    except Exception:
        shutil.rmtree(folder, ignore_errors=True)
        logging.exception('Processing failed')
        raise HTTPException(500, 'Pemrosesan gagal')
    finally:
        lock.release()


@app.delete('/api/photo-enhancer/jobs/{job_id}')
def delete_job(job_id: str):
    """Dipanggil backend setelah aset disalin ke storage-nya sendiri."""
    if not JOB_ID.match(job_id):
        raise HTTPException(422, 'job_id tidak valid')
    folder = STORAGE / job_id
    if not folder.is_dir():
        raise HTTPException(404, 'Job tidak ditemukan')
    shutil.rmtree(folder, ignore_errors=True)
    return {'success': True}
