"""Assemble all 7 square 256x256 WebP dialogue portraits from Gemini artwork."""

from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

BRAIN = Path(
    r"C:\Users\Jerremilie\.gemini\antigravity\brain\a441ec76-2d8b-46c9-91ce-0033e31f6199"
)
REPO = Path(r"h:\AIGame\FurryMagicSchoolBus")
OUT_PNG = REPO / "assets-src" / "concept" / "portraits"
OUT_WEBP = REPO / "public" / "ui" / "portraits"

LINDA_WARM_SRC = BRAIN / "linda_warm_1796642557609.jpg"
LINDA_EXPR_SRC = REPO / "assets-src" / "concept" / "linda" / "linda-expressions.png"
OMNI_DEADPAN_SRC = BRAIN / "omni_deadpan_1796642535877.jpg"
OMNI_ALERT_SRC = BRAIN / "omni_alert_1796642555702.jpg"


def flood_extract_bust(
    img: Image.Image, crop_box: tuple[int, int, int, int], threshold: float = 20.0
) -> Image.Image:
    """Extract a bust cleanly by flood-filling only connected exterior flat-gray background."""
    sub = img.crop(crop_box).convert("RGBA")
    arr = np.array(sub, dtype=np.float32)
    h, w, _ = arr.shape
    bg = arr[2, 2, :3]
    dist = np.linalg.norm(arr[:, :, :3] - bg, axis=2)

    visited = np.zeros((h, w), dtype=bool)
    exterior = np.zeros((h, w), dtype=bool)
    q: deque[tuple[int, int]] = deque()
    for x in range(w):
        for y in (0, h - 1):
            if dist[y, x] < threshold and not visited[y, x]:
                visited[y, x] = True
                q.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if dist[y, x] < threshold and not visited[y, x]:
                visited[y, x] = True
                q.append((y, x))

    while q:
        cy, cx = q.popleft()
        exterior[cy, cx] = True
        for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            ny, nx = cy + dy, cx + dx
            if 0 <= ny < h and 0 <= nx < w and not visited[ny, nx]:
                if dist[ny, nx] < threshold:
                    visited[ny, nx] = True
                    q.append((ny, nx))

    alpha = np.where(exterior, 0, 255).astype(np.uint8)
    mask_img = Image.fromarray(alpha).filter(ImageFilter.GaussianBlur(radius=1.1))
    a_float = np.array(mask_img, dtype=np.float32) / 255.0

    # Gently pull edge halo back toward foreground tint
    fg_rgb = arr[:, :, :3].copy()
    edge = (a_float > 0.05) & (a_float < 0.92)
    fg_rgb[edge] = np.clip((fg_rgb[edge] - bg * (1.0 - a_float[edge, None])) / a_float[edge, None], 0, 255)

    out = np.dstack([fg_rgb.astype(np.uint8), (a_float * 255).astype(np.uint8)])
    return Image.fromarray(out)


def make_slate_backdrop(size: int = 1024) -> Image.Image:
    """Create a dark slate-navy portrait backdrop matching linda_warm."""
    yy, xx = np.mgrid[0:size, 0:size]
    cx, cy = size * 0.5, size * 0.44
    r = np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2) / (size * 0.72)
    t = np.clip(1.0 - r * 0.5, 0.72, 1.08)
    base = np.array([34.0, 44.0, 66.0])
    rgb = np.clip(base * t[:, :, None], 16, 48).astype(np.uint8)
    return Image.fromarray(rgb).convert("RGBA")


def compose_bust_portrait(bust: Image.Image, target_w: int, top_y: int) -> Image.Image:
    """Scale and composite an extracted bust onto the matching dark slate-navy canvas."""
    scale = target_w / bust.width
    nh = int(round(bust.height * scale))
    resized = bust.resize((target_w, nh), Image.Resampling.LANCZOS)
    canvas = make_slate_backdrop(1024)
    ox = (1024 - target_w) // 2
    canvas.paste(resized, (ox, top_y), resized)
    return canvas.convert("RGB")


def build_linda_sleepy(warm: Image.Image) -> Image.Image:
    """Create a peaceful closed-eyes sleeping Linda portrait from linda_warm."""
    base = warm.convert("RGBA")

    # Subtle peaceful twilight warmth/coolness balance
    overlay = Image.new("RGBA", base.size, (18, 28, 56, 26))
    base = Image.alpha_composite(base, overlay)
    arr = np.array(base.convert("RGB"), dtype=np.float32)

    # Fully cover both eye openings with blended upper-lid -> lower-cheek fur gradient
    for ex0, ex1, lid_top, eye_bot in (
        (354, 498, 410, 506),
        (594, 712, 404, 498),
    ):
        top_strip = arr[lid_top : lid_top + 10, ex0:ex1].mean(axis=0)  # (width, 3)
        bot_strip = arr[eye_bot : eye_bot + 10, ex0:ex1].mean(axis=0)  # (width, 3)

        yy, xx = np.mgrid[lid_top + 4 : eye_bot + 2, ex0:ex1]
        cx = 0.5 * (ex0 + ex1)
        cy = 0.5 * (lid_top + 4 + eye_bot + 2)
        rx = 0.5 * (ex1 - ex0)
        ry = 0.5 * (eye_bot + 2 - (lid_top + 4))
        ell = ((xx - cx) / rx) ** 4 + ((yy - cy) / ry) ** 4
        mask = np.clip((1.0 - ell) * 2.8, 0.0, 1.0)

        v_norm = np.clip((yy - (lid_top + 4)) / max(1.0, (eye_bot - lid_top - 2)), 0.0, 1.0)
        lid_blend = (1.0 - v_norm[:, :, None] ** 1.35) * top_strip[None, :, :] + (v_norm[:, :, None] ** 1.35) * bot_strip[None, :, :]
        lash_curve_y = 0.5 * (lid_top + eye_bot) + 18
        shade = 1.0 - 0.10 * np.exp(-((yy - lash_curve_y) / 9.0) ** 2)
        lid_fill = np.clip(lid_blend * shade[:, :, None], 0, 255)

        patch = arr[lid_top + 4 : eye_bot + 2, ex0:ex1]
        arr[lid_top + 4 : eye_bot + 2, ex0:ex1] = patch * (1.0 - mask[:, :, None]) + lid_fill * mask[:, :, None]

    out = Image.fromarray(arr.astype(np.uint8)).convert("RGBA")
    lash_layer = Image.new("RGBA", out.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(lash_layer, "RGBA")
    for x0, y0, xm, ym, x1, y1 in (
        (372, 464, 434, 483, 486, 462),
        (606, 460, 650, 476, 696, 456),
    ):
        pts = []
        for i in range(29):
            t = i / 28.0
            px = (1 - t) ** 2 * x0 + 2 * (1 - t) * t * xm + t ** 2 * x1
            py = (1 - t) ** 2 * y0 + 2 * (1 - t) * t * ym + t ** 2 * y1
            pts.append((px, py))
        draw.line(pts, fill=(40, 22, 13, 235), width=6, joint="curve")
        pts2 = [(px, py + 2.5) for px, py in pts[3:-3]]
        draw.line(pts2, fill=(84, 42, 24, 90), width=4, joint="curve")

    out = Image.alpha_composite(out, lash_layer.filter(ImageFilter.GaussianBlur(radius=0.8))).convert("RGB")
    out = ImageEnhance.Color(out).enhance(0.95)
    return out


def build_omni_scanning(deadpan: Image.Image) -> Image.Image:
    """Create bright cyan-mint active scanning mode OMNI portrait inside matching brass bezel."""
    base = deadpan.convert("RGB")
    arr = np.array(base, dtype=np.float32)

    yy, xx = np.mgrid[0:1024, 0:1024]
    cx, cy = 512.0, 512.0
    dx, dy = xx - cx, yy - cy
    dist = np.sqrt(dx * dx + dy * dy)
    inside = np.clip((332.0 - dist) / 28.0, 0.0, 1.0)
    arr[:, :, 1] = np.clip(arr[:, :, 1] + inside * (arr[:, :, 1] * 0.24 + 14), 0, 255)
    arr[:, :, 2] = np.clip(arr[:, :, 2] + inside * (arr[:, :, 2] * 0.18 + 12), 0, 255)

    ang = (np.arctan2(dy, dx) + np.pi) % (2 * np.pi)
    sweep = np.exp(-((ang - 2.35) ** 2) / 0.28) * inside * (dist < 292)
    arr[:, :, 1] = np.clip(arr[:, :, 1] + sweep * 85.0, 0, 255)
    arr[:, :, 2] = np.clip(arr[:, :, 2] + sweep * 95.0, 0, 255)

    img = Image.fromarray(arr.astype(np.uint8)).convert("RGBA")
    # Render overlays at 2x resolution then downsample for smooth anti-aliasing
    fx_hi = Image.new("RGBA", (2048, 2048), (0, 0, 0, 0))
    draw = ImageDraw.Draw(fx_hi, "RGBA")

    draw.ellipse((476, 476, 1572, 1572), outline=(120, 255, 232, 155), width=6)
    draw.arc((432, 432, 1616, 1616), start=205, end=315, fill=(145, 255, 238, 230), width=12)
    draw.arc((432, 432, 1616, 1616), start=25, end=135, fill=(90, 235, 255, 210), width=10)

    for deg in range(0, 360, 15):
        rad = np.deg2rad(deg)
        r0 = 524 if deg % 45 == 0 else 548
        r1 = 584
        x0, y0 = 1024.0 + np.cos(rad) * r0, 1024.0 + np.sin(rad) * r0
        x1, y1 = 1024.0 + np.cos(rad) * r1, 1024.0 + np.sin(rad) * r1
        w = 8 if deg % 45 == 0 else 4
        draw.line((x0, y0, x1, y1), fill=(150, 255, 236, 205), width=w)

    # Translucent active core pulse
    draw.ellipse((956, 956, 1092, 1092), fill=(120, 255, 236, 110), outline=(195, 255, 246, 220), width=6)
    draw.ellipse((996, 996, 1052, 1052), fill=(225, 255, 250, 215))

    fx = fx_hi.resize((1024, 1024), Image.Resampling.LANCZOS)
    fx_glow = fx.filter(ImageFilter.GaussianBlur(radius=7))
    img = Image.alpha_composite(img, fx_glow)
    img = Image.alpha_composite(img, fx)
    return img.convert("RGB")


def save_portrait(name: str, img: Image.Image) -> None:
    OUT_PNG.mkdir(parents=True, exist_ok=True)
    OUT_WEBP.mkdir(parents=True, exist_ok=True)
    raw_path = OUT_PNG / f"{name}.png"
    webp_path = OUT_WEBP / f"{name}.webp"
    img.convert("RGB").save(raw_path, "PNG")
    thumb = img.convert("RGB").resize((256, 256), Image.Resampling.LANCZOS)
    thumb.save(webp_path, "WEBP", quality=88, method=6)
    print(f"Saved {name}: png={raw_path.stat().st_size}B, webp={webp_path.stat().st_size}B")


def main() -> None:
    warm = Image.open(LINDA_WARM_SRC).convert("RGB")
    expr = Image.open(LINDA_EXPR_SRC).convert("RGB")
    omni_deadpan = Image.open(OMNI_DEADPAN_SRC).convert("RGB")
    omni_alert = Image.open(OMNI_ALERT_SRC).convert("RGB")

    # Left bust (teasing smirk) & center bust (wide curious eyes) from Gemini sheet
    teasing_bust = flood_extract_bust(expr, (45, 50, 455, 705), threshold=20.0)
    curious_bust = flood_extract_bust(expr, (455, 130, 935, 695), threshold=20.0)

    linda_teasing = compose_bust_portrait(teasing_bust, target_w=730, top_y=120)
    linda_curious = compose_bust_portrait(curious_bust, target_w=850, top_y=155)
    linda_sleepy = build_linda_sleepy(warm)
    omni_scanning = build_omni_scanning(omni_deadpan)

    save_portrait("linda-warm", warm)
    save_portrait("linda-teasing", linda_teasing)
    save_portrait("linda-curious", linda_curious)
    save_portrait("linda-sleepy", linda_sleepy)
    save_portrait("omni-deadpan", omni_deadpan)
    save_portrait("omni-alert", omni_alert)
    save_portrait("omni-scanning", omni_scanning)


if __name__ == "__main__":
    main()
