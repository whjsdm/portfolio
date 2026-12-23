"""Build the single-request portfolio with Python 3 and FFmpeg.

    python build.py [--offline /path/to/portfolio.html]

Edit portfolio.template.html, styles.css and app.js, then rebuild index.html.
The optional standalone file embeds the high-resolution originals.
"""
import argparse
import base64
from concurrent.futures import ThreadPoolExecutor
import gzip
from pathlib import Path
import re
import subprocess
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parent
ASSETS = ROOT / 'assets'
CLIPS = {
    'canvas': ('karmapp-canvas', 376, 25, 28),
    'bp': ('karmabp-interface', 344, 15, 26),
    'rhythm': ('karmapp-rhythm', 800, 24, 25),
    'chromai': ('chromai-native-preview', 464, 25, 25),
}
STREAMED_CLIPS = {
    'review': 'handreview-interface.mp4',
    'review-portrait': 'handreview-interface-mobile.mp4',
}


def convert(source, target, *options):
    subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-i', str(source),
                    *options, str(target)], check=True)
    return target.read_bytes()


def compact(source, folder):
    target = folder / source.name
    if source.suffix == '.webp':
        # Keep text and the demo QR patterns crisp.
        if source.stem.startswith('wechat-'):
            return source.read_bytes()
        if source.stem == 'amd-rocm-award':
            width = 600
        else:
            width = 960 if source.stem.startswith(('handreview', 'chromai', 'amd-')) else 390
        small = convert(source, target, '-vf', f'scale={width}:-1:flags=lanczos',
                        '-frames:v', '1', '-c:v', 'libwebp', '-quality', '78')
        return min(small, source.read_bytes(), key=len)
    _, width, fps, quality = next(c for c in CLIPS.values() if c[0] == source.stem)
    return convert(source, target, '-vf', f'fps={fps},scale={width}:-2:flags=lanczos',
                   '-pix_fmt', 'yuv420p', '-an', '-c:v', 'libx264', '-threads', '4',
                   '-preset', 'slow', '-crf', str(quality), '-movflags', '+faststart')


def markup():
    html, css, js = [(ROOT / file).read_text(encoding='utf-8')
                     for file in ('portfolio.template.html', 'styles.css', 'app.js')]
    html = html.replace('<html lang=', '<html data-packed lang=')
    html = html.replace('<link rel="stylesheet" href="styles.css">', '<style>\n' + css + '</style>')

    def prepare_image(match):
        tag = match.group()
        name = match[1]
        fallback = re.sub(r' id="[^"]+"', '', tag)
        tag = tag.replace(f'src="assets/{name}.webp"', f'data-shot="{name}"')
        return tag + '<noscript>' + fallback + '</noscript>'

    html = re.sub(r'<img [^>]*src="assets/([\w-]+)\.webp"[^>]*>', prepare_image, html)
    html = re.sub(r'poster="assets/([\w-]+)\.webp"', r'data-cover="\1"', html)
    html = re.sub(r'src="(assets/[\w-]+\.mp4(?:\?[^"]*)?)"', r'data-original="\1"', html)
    html = html.replace('<script src="app.js"></script>', '<script>\n' + js + '\n</script>\n<!-- media -->')
    # First the hero, then the project covers and remaining gallery images.
    shots = list(dict.fromkeys(re.findall(r'data-shot="([\w-]+)"', html)))
    shots.extend(p.stem for p in sorted(ASSETS.glob('*.webp'))
                 if p.stem not in shots and f'"{p.stem}"' in js)
    assert len(shots) >= 12 and 'src="app.js"' not in html and 'href="styles.css"' not in html
    return html, shots


def write_page(dest, html, shots, assets):
    def payload(fn, key, filename):
        data = base64.b64encode(assets[filename]).decode('ascii')
        return f'<script>{fn}("{key}","{data}")</script>\n'

    parts = [payload('addShot', s, s + '.webp') for s in shots]
    movie_names = {key: clip[0] + '.mp4' for key, clip in CLIPS.items()} | STREAMED_CLIPS
    parts += [payload('addClip', key, filename) for key, filename in movie_names.items() if filename in assets]
    content = html.replace('<!-- media -->', ''.join(parts)).encode('utf-8')
    dest.write_bytes(content)
    print(dest.name, len(content), 'bytes / gzip', len(gzip.compress(content)))


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--offline', type=Path)
    args = parser.parse_args()
    template, shots = markup()
    paths = [ASSETS / (s + '.webp') for s in shots]
    paths += [ASSETS / (c[0] + '.mp4') for c in CLIPS.values()]
    with TemporaryDirectory() as temp, ThreadPoolExecutor(max_workers=3) as pool:
        jobs = {p.name: pool.submit(compact, p, Path(temp)) for p in paths}
        assets = {name: job.result() for name, job in jobs.items()}
    print('Text, layout and interactions / gzip', len(gzip.compress(template.encode('utf-8'))))
    print('Preview images', sum(len(data) for file, data in assets.items() if file.endswith('.webp')))
    write_page(ROOT / 'index.html', template, shots, assets)
    if args.offline:
        offline_paths = paths + [ASSETS / filename for filename in STREAMED_CLIPS.values()]
        write_page(args.offline, template, shots, {p.name: p.read_bytes() for p in offline_paths})
