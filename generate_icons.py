import os
from PIL import Image, ImageDraw, ImageFont


SOURCE_IMAGE = "Arshi_Enterprises_Logo.png"
BASE_RES = os.path.join("client", "android", "app", "src", "main", "res")


def make_radial_vignette_mask(size, inner_ratio=0.58, outer_ratio=0.96):
    """Smooth radial alpha mask so foreground/logo blends seamlessly with dark backdrop."""
    mask = Image.new("L", (size, size), 0)
    cx = cy = size / 2.0
    r_inner = (size / 2.0) * inner_ratio
    r_outer = (size / 2.0) * outer_ratio
    px = mask.load()
    for y in range(size):
        dy = y - cy
        for x in range(size):
            dx = x - cx
            d = (dx * dx + dy * dy) ** 0.5
            if d <= r_inner:
                px[x, y] = 255
            elif d >= r_outer:
                px[x, y] = 0
            else:
                t = 1.0 - (d - r_inner) / (r_outer - r_inner)
                # Smoothstep curve for zero visible halo
                alpha = int(255 * (t * t * (3.0 - 2.0 * t)))
                px[x, y] = alpha
    return mask


def make_rounded_mask(size, radius_ratio=0.22):
    mask = Image.new("L", (size, size), 0)
    draw = ImageDraw.Draw(mask)
    r = int(size * radius_ratio)
    draw.rounded_rectangle([0, 0, size - 1, size - 1], radius=r, fill=255)
    return mask


def make_circle_mask(size):
    mask = Image.new("L", (size, size), 0)
    draw = ImageDraw.Draw(mask)
    draw.ellipse([0, 0, size - 1, size - 1], fill=255)
    return mask


def load_font(bold=True, size=32):
    candidates = [
        r"C:\Windows\Fonts\segoeuib.ttf" if bold else r"C:\Windows\Fonts\segoeui.ttf",
        r"C:\Windows\Fonts\arialbd.ttf" if bold else r"C:\Windows\Fonts\arial.ttf",
    ]
    for path in candidates:
        if os.path.exists(path):
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()


def draw_tracked_text(draw, center_x, y, text, font, fill, tracking=4):
    widths = [draw.textbbox((0, 0), ch, font=font)[2] for ch in text]
    total_w = sum(widths) + tracking * max(0, len(text) - 1)
    cursor = center_x - total_w / 2.0
    for ch, w in zip(text, widths):
        draw.text((cursor, y), ch, font=font, fill=fill)
        cursor += w + tracking


def generate_icons(src: Image.Image):
    # Master web/client icon (512x512 crisp full-bleed square PNG)
    web_logo = src.resize((512, 512), Image.Resampling.LANCZOS)
    web_target = os.path.join("client", "public", "arshi_logo.png")
    os.makedirs(os.path.dirname(web_target), exist_ok=True)
    web_logo.save(web_target, "PNG", optimize=True)
    print(f"Saved web logo: {web_target} (512x512)")

    # Android mipmap sizes: legacy (48dp baseline) & adaptive foreground (108dp baseline)
    legacy_sizes = {
        "mdpi": 48,
        "hdpi": 72,
        "xhdpi": 96,
        "xxhdpi": 144,
        "xxxhdpi": 192,
    }
    adaptive_sizes = {
        "mdpi": 108,
        "hdpi": 162,
        "xhdpi": 216,
        "xxhdpi": 324,
        "xxxhdpi": 432,
    }

    for density, sz in legacy_sizes.items():
        folder = os.path.join(BASE_RES, f"mipmap-{density}")
        os.makedirs(folder, exist_ok=True)

        # Standard rounded-square launcher icon
        sq = src.resize((sz, sz), Image.Resampling.LANCZOS).convert("RGBA")
        sq.putalpha(make_rounded_mask(sz, 0.22))
        sq.save(os.path.join(folder, "ic_launcher.png"), "PNG", optimize=True)

        # Round launcher icon
        rd = src.resize((sz, sz), Image.Resampling.LANCZOS).convert("RGBA")
        rd.putalpha(make_circle_mask(sz))
        rd.save(os.path.join(folder, "ic_launcher_round.png"), "PNG", optimize=True)

        # Adaptive foreground (centered emblem occupying ~76% of 108dp canvas, soft-blended edges)
        fg_sz = adaptive_sizes[density]
        fg_canvas = Image.new("RGBA", (fg_sz, fg_sz), (0, 0, 0, 0))
        inner_sz = int(fg_sz * 0.80)
        emblem = src.resize((inner_sz, inner_sz), Image.Resampling.LANCZOS).convert("RGBA")
        emblem.putalpha(make_radial_vignette_mask(inner_sz, inner_ratio=0.50, outer_ratio=0.92))
        offset = (fg_sz - inner_sz) // 2
        fg_canvas.paste(emblem, (offset, offset), emblem)
        fg_canvas.save(os.path.join(folder, "ic_launcher_foreground.png"), "PNG", optimize=True)
        print(f"Generated Android mipmap-{density} icons ({sz}px / {fg_sz}px adaptive)")


def build_splash_image(src: Image.Image, width: int, height: int) -> Image.Image:
    # Vertical smooth gradient from #0B1526 (top) to #0B272A (mid) to #063C30 (bottom)
    bg = Image.new("RGBA", (width, height), (11, 21, 38, 255))
    bg_draw = ImageDraw.Draw(bg)
    for y in range(height):
        t = y / max(1, height - 1)
        if t < 0.55:
            u = t / 0.55
            r = int(11 + u * (11 - 11))
            g = int(21 + u * (39 - 21))
            b = int(38 + u * (42 - 38))
        else:
            u = (t - 0.55) / 0.45
            r = int(11 + u * (6 - 11))
            g = int(39 + u * (60 - 39))
            b = int(42 + u * (48 - 42))
        bg_draw.line([(0, y), (width, y)], fill=(r, g, b, 255))

    min_dim = min(width, height)
    is_landscape = width > height

    # Logo tile size proportional to screen
    logo_sz = int(min_dim * (0.34 if is_landscape else 0.36))
    emblem = src.resize((logo_sz, logo_sz), Image.Resampling.LANCZOS).convert("RGBA")
    emblem.putalpha(make_rounded_mask(logo_sz, 0.24))

    # Subtle glowing frame ring around logo
    pad = max(3, int(logo_sz * 0.025))
    frame_sz = logo_sz + pad * 2
    frame = Image.new("RGBA", (frame_sz, frame_sz), (0, 0, 0, 0))
    f_draw = ImageDraw.Draw(frame)
    f_draw.rounded_rectangle(
        [0, 0, frame_sz - 1, frame_sz - 1],
        radius=int(frame_sz * 0.24),
        fill=(16, 185, 129, 30),
        outline=(52, 211, 153, 140),
        width=max(2, logo_sz // 64),
    )

    center_x = width // 2
    shift_up = int(height * (0.09 if is_landscape else 0.06))
    logo_y = (height - logo_sz) // 2 - shift_up
    bg.alpha_composite(frame, (center_x - frame_sz // 2, logo_y - pad))
    bg.alpha_composite(emblem, (center_x - logo_sz // 2, logo_y))

    # Brand lockup typography below the emblem
    draw = ImageDraw.Draw(bg)
    title_font_sz = max(14, int(min_dim * 0.056))
    sub_font_sz = max(9, int(min_dim * 0.025))
    title_font = load_font(bold=True, size=title_font_sz)
    sub_font = load_font(bold=True, size=sub_font_sz)

    title_y = logo_y + logo_sz + int(min_dim * 0.055)
    draw_tracked_text(
        draw,
        center_x,
        title_y,
        "ARSHI ENTERPRISES",
        title_font,
        fill=(248, 250, 252, 255),
        tracking=max(2, title_font_sz // 6),
    )

    sub_y = title_y + int(title_font_sz * 1.45)
    draw_tracked_text(
        draw,
        center_x,
        sub_y,
        "SMART ATTENDANCE SYSTEM",
        sub_font,
        fill=(52, 211, 153, 235),
        tracking=max(1, sub_font_sz // 3),
    )

    return bg.convert("RGB")


def generate_splashes(src: Image.Image):
    splash_targets = {
        "drawable/splash.png": (720, 1280),
        "drawable-port-mdpi/splash.png": (320, 480),
        "drawable-port-hdpi/splash.png": (480, 800),
        "drawable-port-xhdpi/splash.png": (720, 1280),
        "drawable-port-xxhdpi/splash.png": (960, 1600),
        "drawable-port-xxxhdpi/splash.png": (1280, 1920),
        "drawable-land-mdpi/splash.png": (480, 320),
        "drawable-land-hdpi/splash.png": (800, 480),
        "drawable-land-xhdpi/splash.png": (1280, 720),
        "drawable-land-xxhdpi/splash.png": (1600, 960),
        "drawable-land-xxxhdpi/splash.png": (1920, 1280),
    }

    for rel_path, (w, h) in splash_targets.items():
        out_path = os.path.join(BASE_RES, rel_path)
        os.makedirs(os.path.dirname(out_path), exist_ok=True)
        splash = build_splash_image(src, w, h)
        splash.save(out_path, "PNG", optimize=True)
        print(f"Generated splash: {rel_path} ({w}x{h})")


def main():
    if not os.path.exists(SOURCE_IMAGE):
        raise FileNotFoundError(f"Missing master logo image: {SOURCE_IMAGE}")
    src = Image.open(SOURCE_IMAGE).convert("RGBA")
    generate_icons(src)
    generate_splashes(src)
    print("All icons and splash screens generated cleanly!")


if __name__ == "__main__":
    main()
