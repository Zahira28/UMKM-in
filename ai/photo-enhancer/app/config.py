import os
from pathlib import Path

# --- Model & storage -------------------------------------------------------
MODEL = os.getenv('MODEL', 'isnet-general-use')
STORAGE = Path(os.getenv('STORAGE_DIR', 'storage')).resolve()
JOB_TTL_MINUTES = int(os.getenv('JOB_TTL_MINUTES', '60'))  # 0 = jangan hapus otomatis

# --- Batas upload ----------------------------------------------------------
MAX_UPLOAD = 10 * 1024**2
MAX_PIXELS = 25_000_000

# --- Segmentasi ------------------------------------------------------------
MASK_LOW = 55
MASK_HIGH = 235
FEATHER = .7
MAX_ROTATION = 15  # batas koreksi auto_align (derajat)

# --- Layout awal di canvas 1024x1024 --------------------------------------
SIZE = 1024
FIT_W = .76        # lebar maksimum produk (fraksi canvas)
FIT_H = .62        # tinggi maksimum produk (fraksi canvas)
BASELINE = .78     # posisi dasar produk dari atas (fraksi canvas)
ALPHA_EDGE = 140   # ambang alpha untuk bbox produk & bayangan

THEMES = {
    'white': (250, 250, 250),
    'beige': (231, 218, 199),
    'dark': (35, 38, 45),
    'pastel': (221, 231, 242),
    'sage': (191, 207, 188),
    'warm': (218, 190, 163),
}
