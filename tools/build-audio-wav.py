"""Losslessly wrap original signed 8SVX samples in WAV, preserving sample/loop counts."""
import hashlib
import json
from pathlib import Path
import struct
import wave

source = Path('external/original/HiredGunsCD32_DevFiles')
target = Path('build/preview/art/audio')
target.mkdir(parents=True, exist_ok=True)
manifest = {}
effects = 'Footstep Bump GunReload NewGun1 NewGun2 GunEmpty EggHatch Explosion LaserCrack Arc Cast DoorOpening DoorClosed BlockSlide Button Teleport'.split()
extras = 'Bark Bat Grumble Drip DTS EchoScream FemaleGrunt Gun Lift MaleGrunt MetalClang Roar Swipe Swish Voice Thunder Unlock'.split()
paths = [source / 'Audio' / folder / (name + '.8svx')
         for folder, names in [('Effects', effects), ('ExtraEffects', extras)] for name in names]
paths += sorted((source / 'Test/HiredGunsCD32/Atmos').glob('*.sfx'))
for path in paths:
    data = path.read_bytes()
    if data[:4] != b'FORM' or data[8:12] != b'8SVX':
        raise ValueError(f'Not an original 8SVX sample: {path}')
    pos = 12
    start = end = 0
    samples = header = None
    while pos + 8 <= len(data):
        tag = data[pos:pos+4]
        size = struct.unpack_from('>I', data, pos+4)[0]
        body = data[pos+8:pos+8+size]
        if len(body) != size:
            raise ValueError(f'Truncated audio: {path}')
        if tag == b'VHDR':
            header = body
            start, length = struct.unpack_from('>II', body)
            end = start + length
        elif tag == b'BODY':
            samples = body
        pos += 8 + size + (size & 1)
    if samples is None or header is None or header[15] != 0 or not 0 <= start <= end <= len(samples):
        raise ValueError(f'Invalid or compressed audio: {path}')
    with wave.open(str(target / (path.stem + '.wav')), 'wb') as output:
        output.setnchannels(1)
        output.setsampwidth(1)
        output.setframerate(22050)
        output.writeframes(bytes(value ^ 128 for value in samples))
    manifest[path.stem] = dict(start=start / 22050, end=end / 22050,
                               samples=len(samples), source=str(path.relative_to(source)),
                               source_sha256=hashlib.sha256(data).hexdigest())
(target / 'loops.json').write_text(json.dumps(manifest, indent=2) + '\n')
print(f'Rebuilt {len(manifest)} original sound effects and ambient samples.')
