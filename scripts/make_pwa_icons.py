"""Render clean, pixel-crisp install icons in the dedicated art directory."""
from pathlib import Path
from PIL import Image, ImageDraw

art = Path(__file__).resolve().parents[1] / "public" / "art"
source = Image.open(art / "lantern.png").convert("RGBA")
nearest = getattr(Image, "Resampling", Image).NEAREST

for size, name, inset in ((192, "icon-192.png", 39), (512, "icon-512.png", 102),
                          (512, "icon-maskable-512.png", 115)):
    canvas = Image.new("RGBA", (size, size), "#63362f")
    draw = ImageDraw.Draw(canvas)
    frame = size // 26
    draw.rectangle((frame, frame, size - frame - 1, size - frame - 1),
                   outline="#d49b65", width=max(1, size // 90))
    draw.rectangle((frame * 2, frame * 2, size - frame * 2 - 1, size - frame * 2 - 1),
                   outline="#efbf7c", width=max(1, size // 180))
    width = height = size - inset * 2
    icon = source.resize((width, height), nearest)
    canvas.alpha_composite(icon, ((size - width) // 2, (size - height) // 2))
    canvas.convert("RGB").save(art / name, optimize=True)
