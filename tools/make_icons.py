"""Sinh icon PNG cho PWA (không cần thư viện ngoài): bánh pizza trên nền màu thương hiệu.

    python3 tools/make_icons.py
"""
import math
import os
import struct
import sys
import zlib

OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'icons')
COLOR = sys.argv[1] if len(sys.argv) > 1 else '#d9432f'


def hex_rgb(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)) + (255,)


def png(path, size, px):
    raw = b''.join(b'\x00' + bytes(v for p in px[y * size:(y + 1) * size] for v in p) for y in range(size))

    def chunk(tag, data):
        c = tag + data
        return struct.pack('>I', len(data)) + c + struct.pack('>I', zlib.crc32(c) & 0xFFFFFFFF)

    with open(path, 'wb') as f:
        f.write(b'\x89PNG\r\n\x1a\n')
        f.write(chunk(b'IHDR', struct.pack('>IIBBBBB', size, size, 8, 6, 0, 0, 0)))
        f.write(chunk(b'IDAT', zlib.compress(raw, 9)))
        f.write(chunk(b'IEND', b''))


def scene(u, v):
    """Màu tại (u, v) so với tâm bánh, bán kính bánh = 1. None = nền. Miếng trên-phải kéo lệch ra ngoài."""
    ang = math.degrees(math.atan2(-(v + 0.10), u - 0.10))
    if 22 < ang < 68:
        u, v = u - 0.10, v + 0.10            # miếng được kéo ra
    elif 20 < math.degrees(math.atan2(-v, u)) < 70:
        return None
    d = math.hypot(u, v)
    if d > 1:
        return None
    if d > 0.83:
        return (217, 150, 63, 255)           # viền bánh
    for x, y in ((0.42, -0.42), (-0.3, -0.48), (-0.55, 0.12), (-0.12, 0.5), (0.45, 0.35), (-0.02, -0.02)):
        if math.hypot(u - x, v - y) < 0.155:
            return (168, 40, 28, 255)        # xúc xích
    for x, y, t in ((0.1, -0.5, 0.5), (-0.36, -0.16, 2.2), (0.22, 0.2, 1.2), (-0.45, 0.46, 0.2)):
        du, dv = u - x, v - y
        p, q = du * math.cos(t) + dv * math.sin(t), -du * math.sin(t) + dv * math.cos(t)
        if (p / 0.13) ** 2 + (q / 0.06) ** 2 < 1:
            return (63, 145, 66, 255)        # lá húng
    return (255, 207, 77, 255)               # phô mai


def draw(size, radius, inset):
    """radius: bo góc nền (0 = vuông, cho maskable/apple). inset: lề an toàn quanh bánh (0..0.5)."""
    bg = hex_rgb(COLOR)
    r = radius * size
    R = size * (0.5 - inset)
    px = []
    n = 3                                    # khử răng cưa 3x3
    for y in range(size):
        for x in range(size):
            acc = [0, 0, 0, 0]
            for i in range(n * n):
                sx, sy = x + (i % n + 0.5) / n, y + (i // n + 0.5) / n
                cx, cy = min(max(sx, r), size - r), min(max(sy, r), size - r)
                if (sx - cx) ** 2 + (sy - cy) ** 2 > r * r and r:
                    continue
                c = scene((sx - size / 2) / R, (sy - size / 2) / R) or bg
                for k in range(3):
                    acc[k] += c[k]
                acc[3] += 1
            m = acc[3]
            px.append((acc[0] // m, acc[1] // m, acc[2] // m, 255 * m // (n * n)) if m else (0, 0, 0, 0))
    return px


os.makedirs(OUT, exist_ok=True)
for name, size, radius, inset in (('icon-192.png', 192, 0.22, 0.14), ('icon-512.png', 512, 0.22, 0.14),
                                  ('apple-touch-icon.png', 180, 0, 0.14), ('icon-maskable-512.png', 512, 0, 0.23)):
    png(os.path.join(OUT, name), size, draw(size, radius, inset))
    print('wrote', name)
