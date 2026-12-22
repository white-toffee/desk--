"""Render an original, instrumental loop with only the Python standard library."""

from array import array
from math import exp, pi, sin
from pathlib import Path
import wave

rate = 22050
beat = 0.66
length = round(rate * beat * 32)
samples = [0.0] * length


def pluck(at, pitch, volume, duration):
    start = round(at * beat * rate)
    frequency = 440 * 2 ** ((pitch - 69) / 12)
    for sample in range(round(duration * rate)):
        t = sample / rate
        angle = 2 * pi * frequency * t
        envelope = min(t / 0.009, 1) * exp(-3.4 * t) * max(0, min((duration - t) / 0.15, 1))
        tone = sin(angle) + 0.32 * sin(2 * angle) * exp(-2 * t) + 0.16 * sin(3 * angle)
        samples[(start + sample) % length] += volume * envelope * tone


melody = [(0,69),(1.5,72),(3,74),(4.5,76),(6,74),(7,72),
          (9,69),(10.5,67),(12,64),(13.5,67),(15,69),
          (16,72),(17,74),(18.5,76),(20,79),(21.5,76),(22.5,74),
          (24,72),(25.5,69),(27,67),(28,64),(30,69)]
for at, pitch in melody:
    pluck(at, pitch, 0.19, 1.8)
    pluck(at + 0.39, pitch, 0.035, 1.3)
for at, pitch in [(0,45),(4,48),(8,43),(12,40),(16,45),(20,48),(24,43),(28,40)]:
    pluck(at, pitch, 0.18, 2.4)
    pluck(at + 2, pitch + 7, 0.07, 1.45)

target = Path(__file__).resolve().parents[1] / "public" / "music" / "lamp-theme.wav"
target.parent.mkdir(parents=True, exist_ok=True)
with wave.open(str(target), "wb") as track:
    track.setnchannels(1)
    track.setsampwidth(2)
    track.setframerate(rate)
    track.writeframes(array("h", (int(value * 26000) for value in samples)).tobytes())
