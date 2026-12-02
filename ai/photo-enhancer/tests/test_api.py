import io
import json
import time
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from PIL import Image

import app.main as main
from app.enhancer import compute_layout

ROOT = Path(__file__).resolve().parents[1] / 'examples'


@pytest.fixture()
def client(tmp_path, monkeypatch):
    """TestClient dengan model & segmentasi diganti stub (tes cepat, tanpa unduh model)."""
    monkeypatch.setattr(main, 'STORAGE', tmp_path)
    monkeypatch.setattr(main, 'get_session', lambda model: None)

    product = Image.open(ROOT / 'product.png').convert('RGBA')
    base_settings = json.loads((ROOT / 'settings.json').read_text())

    def fake_generate(image, model, theme, auto_align):
        settings = json.loads(json.dumps(base_settings))
        settings['background']['theme'] = theme
        return product, product.getchannel('A'), settings

    monkeypatch.setattr(main, 'generate_studio_assets', fake_generate)
    with TestClient(main.app) as c:
        yield c


def jpeg_bytes():
    buf = io.BytesIO()
    Image.new('RGB', (64, 64), (200, 120, 60)).save(buf, 'JPEG')
    return buf.getvalue()


def test_health(client):
    assert client.get('/health').json()['status'] == 'ok'


def test_process_and_delete(client, tmp_path):
    r = client.post('/api/photo-enhancer/process',
                    files={'file': ('a.jpg', jpeg_bytes(), 'image/jpeg')},
                    data={'theme': 'sage', 'include_preview': 'true'})
    assert r.status_code == 200, r.text
    body = r.json()
    assert body['settings']['background']['theme'] == 'sage'
    assert body['assets']['preview_url'].endswith('/preview.jpg')
    job = body['job_id']
    assert (tmp_path / job / 'product.png').is_file()

    assert client.delete(f'/api/photo-enhancer/jobs/{job}').status_code == 200
    assert not (tmp_path / job).exists()
    assert client.delete(f'/api/photo-enhancer/jobs/{job}').status_code == 404


def test_rejects_non_image_and_bad_format(client):
    r = client.post('/api/photo-enhancer/process', files={'file': ('a.txt', b'bukan gambar', 'text/plain')})
    assert r.status_code == 422
    buf = io.BytesIO()
    Image.new('RGB', (8, 8)).save(buf, 'BMP')
    r = client.post('/api/photo-enhancer/process', files={'file': ('a.bmp', buf.getvalue(), 'image/bmp')})
    assert r.status_code == 415


def test_delete_rejects_bad_job_id(client):
    assert client.delete('/api/photo-enhancer/jobs/..%2F..').status_code in (404, 422)
    assert client.delete('/api/photo-enhancer/jobs/xyz').status_code == 422


def test_busy_returns_503(client):
    main.lock.acquire()
    try:
        r = client.post('/api/photo-enhancer/process', files={'file': ('a.jpg', jpeg_bytes(), 'image/jpeg')})
        assert r.status_code == 503
    finally:
        main.lock.release()


def test_expired_jobs_are_purged(client, tmp_path, monkeypatch):
    old = tmp_path / ('a' * 32)
    old.mkdir()
    (old / 'x.txt').write_text('x')
    past = time.time() - 3 * 3600
    import os
    os.utime(old, (past, past))
    monkeypatch.setattr(main, 'JOB_TTL_MINUTES', 60)
    main.purge_expired()
    assert not old.exists()
