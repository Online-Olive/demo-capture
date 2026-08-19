#!/usr/bin/env python3
"""Measures when text appears and stops growing in a take.

Counts pixels in the composer line that differ from the background, sampled
twice a second. Text grows left to right while typing, so the count rises and
then plateaus. The plateau is where typing finished, which is the only safe
place to cut: cutting earlier chops the typing itself and the content jumps.

Works on light and dark surfaces alike, because the background is taken from
frame 0 rather than assumed to be white.
"""
import subprocess, sys, statistics

path, crop = sys.argv[1], sys.argv[2]
w, h = int(crop.split(':')[0]), int(crop.split(':')[1])
frame = w * h * 3
fps = 2

raw = subprocess.run(
    ['ffmpeg', '-v', 'error', '-i', path, '-vf', f'crop={crop},fps={fps}',
     '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
    capture_output=True).stdout

def lums(block):
    return [(block[i] * 299 + block[i+1] * 587 + block[i+2] * 114) // 1000
            for i in range(0, len(block), 3)]

first = lums(raw[:frame])
bg = statistics.median(first)

counts = []
for f in range(len(raw) // frame):
    ls = lums(raw[f*frame:(f+1)*frame])
    counts.append(sum(1 for l in ls if abs(l - bg) > 60))

peak = max(counts) if counts else 0
if peak == 0:
    print('  no text detected, check the crop')
    sys.exit(1)

start = next((i for i, c in enumerate(counts) if c > peak * 0.05), None)
# Typing is done once the count first reaches 97% of its peak.
end = next((i for i, c in enumerate(counts) if c >= peak * 0.97), None)

print(f'  peak={peak}')
print(f'  typing starts {start/fps:5.1f}s')
print(f'  typing ends   {end/fps:5.1f}s')
print('  trace: ' + ' '.join(f'{i/fps:.0f}s:{c}' for i, c in enumerate(counts) if i % 4 == 0))
