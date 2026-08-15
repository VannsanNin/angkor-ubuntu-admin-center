#!/usr/bin/env python3
"""Generate the Angkor Ubuntu Admin Center application icon.

Draws a stylized Angkor Wat temple silhouette (five towers) over an
Ubuntu-coloured gradient rounded square. Outputs icons/icon.png (512x512).
"""
import math
from PIL import Image, ImageDraw, ImageFilter


def lerp(a, b, t):
    return a + (b - a) * t


def gradient(size, top, bottom):
    img = Image.new("RGB", (size, size))
    d = ImageDraw.Draw(img)
    top_rgb = tuple(int(top[i : i + 2], 16) for i in (1, 3, 5))
    bot_rgb = tuple(int(bottom[i : i + 2], 16) for i in (1, 3, 5))
    for y in range(size):
        t = y / size
        color = tuple(int(lerp(top_rgb[c], bot_rgb[c], t)) for c in range(3))
        d.line([(0, y), (size, y)], fill=color)
    return img


def rounded_mask(size, radius):
    mask = Image.new("L", (size, size), 0)
    d = ImageDraw.Draw(mask)
    d.rounded_rectangle([0, 0, size - 1, size - 1], radius=radius, fill=255)
    return mask


def draw_temple(d, cx, base, width, height, towers):
    """Draw a single temple block with `towers` spires rising above it."""
    left = cx - width // 2
    right = cx + width // 2
    top = base - height
    d.polygon(
        [(left, base), (left, top + height // 2), (cx, top), (right, top + height // 2), (right, base)],
        fill=255,
    )
    # Doorway
    dw = width // 5
    d.rectangle([cx - dw // 2, base - height // 4, cx + dw // 2, base], fill=(0, 0, 0))
    if towers:
        tower_h = height // 2
        tower_w = width // (towers * 2)
        for i in range(towers):
            tx = left + width * (i + 0.5) / towers
            tw = tower_w
            th = tower_h + (towers - i) // 1
            d.polygon(
                [(tx - tw, top + height // 2), (tx - tw * 0.3, top + height // 2 - th),
                 (tx, top + height // 2 - th - th * 0.3), (tx + tw * 0.3, top + height // 2 - th),
                 (tx + tw, top + height // 2)],
                fill=255,
            )


def main():
    size = 1024
    icon = gradient(size, "#E95420", "#5E2750")
    mask = rounded_mask(size, size // 5)
    icon.putalpha(255)

    # Soft glow behind the temple
    glow = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse([size * 0.18, size * 0.30, size * 0.82, size * 0.86], fill=(255, 255, 255, 40))
    glow = glow.filter(ImageFilter.GaussianBlur(size * 0.03))
    icon = Image.alpha_composite(icon.convert("RGBA"), glow)

    overlay = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(overlay)

    cx = size * 0.5
    # Broad base platform
    d.rectangle([size * 0.16, size * 0.78, size * 0.84, size * 0.92], fill=(255, 255, 255, 235))
    d.rectangle([size * 0.16, size * 0.78, size * 0.84, size * 0.82], fill=(255, 255, 255, 120))

    # Central tower
    draw_temple(d, cx, size * 0.78, size * 0.46, size * 0.40, towers=1)
    # Side towers
    draw_temple(d, size * 0.29, size * 0.80, size * 0.22, size * 0.30, towers=1)
    draw_temple(d, size * 0.71, size * 0.80, size * 0.22, size * 0.30, towers=1)
    # Corner towers
    draw_temple(d, size * 0.185, size * 0.86, size * 0.13, size * 0.20, towers=0)
    draw_temple(d, size * 0.815, size * 0.86, size * 0.13, size * 0.20, towers=0)

    icon = Image.alpha_composite(icon, overlay)

    # Apply rounded mask
    alpha = icon.getchannel("A")
    alpha = Image.composite(alpha, Image.new("L", (size, size), 0), mask)
    icon.putalpha(alpha)

    icon = icon.resize((512, 512), Image.LANCZOS)
    out = "src-tauri/icons/icon.png"
    icon.save(out)
    print(f"wrote {out}")


if __name__ == "__main__":
    main()
