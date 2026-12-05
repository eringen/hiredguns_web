#!/usr/bin/env python3
"""Build the original game from scratch; leave only browser/server runtime assets."""
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'external/original/HiredGunsCD32_DevFiles'
OUT = ROOT / 'build/preview'


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def build():
    if OUT.exists():
        shutil.rmtree(OUT)
    (OUT / 'art').mkdir(parents=True)
    for path in [*ROOT.glob('web/*.mjs'), ROOT / 'web/index.html',
                 ROOT / 'web/app.json', *ROOT.glob('src/*.mjs')]:
        shutil.copyfile(path, OUT / path.name)
    for path in ROOT.glob('web/app-icons/*.png'):
        shutil.copyfile(path, OUT / 'art' / path.name)
    for name in ['levels', 'world-png', 'hud-png', 'menu-png', 'audio-wav']:
        subprocess.run([sys.executable, f'tools/build-{name}.py'], cwd=ROOT, check=True)

    modules = {name: f'Data/{folder}.dat/{folder}.mod' for name, folder in
               [('front', 'Front'), ('chselect', 'ChSelect'), ('world', 'World'), ('death', 'Death')]}
    modules.update({f'static-{i:02}': f'Test/HiredGunsCD32/Static/Static{i:02}.mod' for i in range(1, 6)})
    provenance = {}
    for name, relative in modules.items():
        source = SOURCE / relative
        pcm = ROOT / 'build' / f'{name}.pcm'
        target = OUT / f'{name}.mp3'
        print(f'Rendering original module: {relative}', flush=True)
        try:
            with pcm.open('wb') as stream:
                subprocess.run([str(ROOT / 'build/render-music'), str(source)], stdout=stream, check=True)
            subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 's16le', '-ar', '44100',
                            '-ac', '2', '-i', str(pcm), '-codec:a', 'libmp3lame', '-q:a', '4', str(target)], check=True)
        finally:
            pcm.unlink(missing_ok=True)
        provenance[target.name] = {'source': relative, 'source_sha256': digest(source), 'sha256': digest(target)}
    (OUT / 'music-sources.json').write_text(json.dumps(provenance, indent=2) + '\n')

    # Bitplanes/PCM are build inputs; only these two binary tables are read at runtime.
    for path in OUT.rglob('*'):
        if path.is_file() and path.suffix.lower() in {'.bin', '.pcm', '.8svx', '.sfx', '.ilbm'}:
            if path.name not in {'view-palette.bin', 'hud-font.bin'}:
                path.unlink()
    for name in ['art/front-cards.png', 'art/front-colors.json']:
        (OUT / name).unlink()
    (OUT / 'atmos').rmdir()
    files = [p for p in OUT.rglob('*') if p.is_file()]
    print(f'Built {len(files)} runtime files ({sum(p.stat().st_size for p in files) / 1024**2:.1f} MiB).')


if __name__ == '__main__':
    build()
