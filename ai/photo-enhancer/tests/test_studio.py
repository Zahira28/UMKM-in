import json
from pathlib import Path

import numpy as np
from PIL import Image

from app.compositor import render_studio
from app.config import BASELINE, SIZE
from app.enhancer import compute_layout

ROOT = Path(__file__).resolve().parents[1] / 'examples'


def load():
    settings = json.loads((ROOT / 'settings.json').read_text())
    return Image.open(ROOT / 'product.png').convert('RGBA'), settings


def test_render():
    product, settings = load()
    out = render_studio(product, settings)
    assert out.size == (SIZE, SIZE)
    assert out.mode == 'RGB'


def test_layout_sits_on_baseline_and_centered():
    product, settings = load()
    scale, x, y = compute_layout(product, settings['product']['rotation'])
    settings['product'].update(scale=scale, x=x, y=y)
    settings['shadow']['enabled'] = False

    empty = Image.new('RGBA', product.size, (0, 0, 0, 0))
    background = np.asarray(render_studio(empty, settings)).astype(int)
    with_product = np.asarray(render_studio(product, settings)).astype(int)
    changed = (with_product != background).any(axis=2)
    ys, xs = np.where(changed)

    assert abs(ys.max() - SIZE * BASELINE) <= 4           # dasar produk di garis dasar
    assert abs((xs.min() + xs.max()) / 2 - SIZE / 2) <= 4  # terpusat horizontal
    assert xs.min() >= 0 and xs.max() < SIZE and ys.min() >= 0
