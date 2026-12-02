import os
os.environ.setdefault('OMP_NUM_THREADS', '2')

import time
from functools import lru_cache

import cv2
import numpy as np
from PIL import Image, ImageEnhance
from rembg import remove, new_session

from .config import (
    MODEL, SIZE, MASK_LOW, MASK_HIGH, FEATHER, MAX_ROTATION, THEMES,
    FIT_W, FIT_H, BASELINE, ALPHA_EDGE,
)

cv2.setNumThreads(2)


@lru_cache(maxsize=1)
def get_session(model):
    return new_session(model, providers=['CPUExecutionProvider'])


def segment(image, model):
    """Hapus background -> RGBA yang sudah di-crop rapat ke produk."""
    im = image.copy()
    im.thumbnail((1600, 1600))
    raw = np.asarray(remove(im, session=get_session(model), only_mask=True).convert('L'))
    alpha = np.clip((raw.astype(np.float32) - MASK_LOW) * 255 / (MASK_HIGH - MASK_LOW), 0, 255).astype('uint8')
    core = (alpha > 100).astype('uint8')
    count, labels, stats, _ = cv2.connectedComponentsWithStats(core, connectivity=8)
    if count < 2:
        raise ValueError('Produk tidak terdeteksi; turunkan MASK_LOW.')
    largest = stats[1:, cv2.CC_STAT_AREA].max()
    keep = np.zeros_like(core)
    for i in range(1, count):
        if stats[i, cv2.CC_STAT_AREA] >= max(12, largest * .001):
            keep[labels == i] = 1
    keep = cv2.dilate(keep, np.ones((7, 7), np.uint8))
    alpha = alpha * keep
    if FEATHER > 0:
        alpha = cv2.GaussianBlur(alpha, (0, 0), FEATHER)
    alpha[alpha < 5] = 0
    cut = im.convert('RGBA')
    cut.putalpha(Image.fromarray(alpha))
    bbox = cut.getchannel('A').getbbox()
    if bbox is None:
        raise ValueError('Mask kosong')
    return cut.crop(bbox)


def enhance_product(cut):
    """Koreksi cahaya (gamma + CLAHE ringan) dan sedikit sharpen."""
    alpha = cut.getchannel('A')
    rgb = np.array(cut.convert('RGB'))
    lab = cv2.cvtColor(rgb, cv2.COLOR_RGB2LAB)
    l, a, b = cv2.split(lab)
    valid = np.asarray(alpha) > 180
    median = np.median(l[valid]) if valid.any() else 128
    gamma = float(np.clip(np.log(.52) / np.log(np.clip(median / 255, .05, .95)), .78, 1.15))
    lut = np.uint8(np.clip((np.arange(256) / 255) ** gamma * 255, 0, 255))
    l = cv2.LUT(l, lut)
    corrected = cv2.createCLAHE(clipLimit=1.3, tileGridSize=(8, 8)).apply(l)
    l = cv2.addWeighted(l, .85, corrected, .15, 0)
    out = Image.fromarray(cv2.cvtColor(cv2.merge((l, a, b)), cv2.COLOR_LAB2RGB))
    out = ImageEnhance.Sharpness(out).enhance(1.12)
    out.putalpha(alpha)
    return out


def recommend_rotation(product, auto_align=True):
    mask = (np.asarray(product.getchannel('A')) > 180).astype('uint8')
    contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    if not contours or not auto_align:
        return 0.0
    box = cv2.boxPoints(cv2.minAreaRect(max(contours, key=cv2.contourArea)))
    edges = np.roll(box, -1, axis=0) - box
    edge = edges[np.argmax(np.linalg.norm(edges, axis=1))]
    angle = (np.degrees(np.arctan2(edge[1], edge[0])) + 45) % 90 - 45
    return round(float(-angle), 2) if abs(angle) <= MAX_ROTATION else 0.0


def compute_layout(product, rotation):
    """Hitung scale, x, y awal.

    Memakai bounding box alpha SETELAH rotasi (bukan kotak gambar yang diputar),
    sehingga produk berdiri tepat di garis dasar dan terpusat horizontal.
    x/y = titik tengah PNG di canvas (sesuai API_CONTRACT).
    """
    rotated = product.getchannel('A').rotate(-rotation, expand=True, resample=Image.Resampling.BICUBIC)
    bbox = rotated.point(lambda v: 255 if v > ALPHA_EDGE else 0).getbbox()
    if bbox is None:
        raise ValueError('Mask kosong')
    ow, oh = rotated.size
    bw, bh = bbox[2] - bbox[0], bbox[3] - bbox[1]
    scale = min(SIZE * FIT_W / bw, SIZE * FIT_H / bh)
    cx = (bbox[0] + bbox[2]) / 2
    x = SIZE / 2 - (cx - ow / 2) * scale
    y = SIZE * BASELINE - (bbox[3] - oh / 2) * scale
    return scale, x, y


def generate_studio_assets(image, model=MODEL, theme='beige', auto_align=True):
    t = time.perf_counter()
    cut = segment(image, model)
    t1 = time.perf_counter()
    product = enhance_product(cut)
    w, h = product.size
    rotation = recommend_rotation(product, auto_align)
    scale, x, y = compute_layout(product, rotation)
    settings = {
        'schema_version': '1.0',
        'canvas': {'width': SIZE, 'height': SIZE},
        'product': {
            'width': w, 'height': h, 'rotation': rotation, 'scale': scale, 'x': x, 'y': y,
            'brightness': 1., 'contrast': 1., 'saturation': 1.,
        },
        'background': {'theme': theme, 'color': list(THEMES[theme]), 'light_direction': 'left'},
        'shadow': {
            'enabled': True, 'opacity': .55, 'blur': 20, 'offset_x': 12, 'offset_y': 8,
            'scale_x': .95, 'scale_y': .12, 'color': '#1e1814',
        },
        'metadata': {
            'model': model,
            'segmentation_time_s': round(t1 - t, 3),
            'processing_time_s': round(time.perf_counter() - t, 3),
        },
    }
    return product, product.getchannel('A'), settings
