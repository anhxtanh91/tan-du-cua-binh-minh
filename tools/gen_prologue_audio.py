"""Âm thanh Prologue tổng hợp bằng code (không cần file ngoài):
drone = hợp xướng trầm (loop), heart = trống tim dồn dập (loop), horn = kèn trận trầm đục,
clang = kim loại va chạm xa, hiss = tiếng rít khe nứt lan rộng, glitch = tiếng bị bóp méo ("...ren!").
python3 tools/gen_prologue_audio.py -> assets/audio/prologue_*.wav"""
import os, wave
import numpy as np

SR = 22050
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets", "audio")
rng = np.random.default_rng(500)


def save(name, x, gain=0.8):
    x = x / (np.abs(x).max() + 1e-9) * gain
    d = (np.clip(x, -1, 1) * 32767).astype(np.int16)
    with wave.open(os.path.join(OUT, name), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(d.tobytes())
    print(name, len(x) / SR, "s")


def t(sec):
    return np.arange(int(SR * sec)) / SR


def lowpass(x, a):
    y = np.zeros_like(x); acc = 0.0
    for i, v in enumerate(x):
        acc += a * (v - acc); y[i] = acc
    return y


def drone():
    # hợp xướng trầm: các giọng "aah" (sóng răng cưa mềm + formant), tự lặp 8s không vấp
    T = t(8.0)
    out = np.zeros_like(T)
    for f, amp in [(55.0, 1.0), (82.5, 0.6), (110.0, 0.5), (130.8, 0.35), (164.8, 0.25)]:
        for det in (-0.6, 0.0, 0.7):
            ff = f + det
            ff = round(ff * 8.0) / 8.0          # tần số chia hết cho 1/8 Hz -> loop liền
            vib = 0.004 * np.sin(2 * np.pi * 0.25 * T + det)
            ph = 2 * np.pi * ff * T * (1 + vib)
            saw = sum(np.sin(k * ph) / k for k in range(1, 8))
            out += amp * saw
    swell = 0.75 + 0.25 * np.sin(2 * np.pi * T / 8.0)
    out = lowpass(out * swell, 0.08)
    save("prologue_drone.wav", out, 0.55)


def heart():
    # nhịp tim dồn dập ~ 100 bpm: "lub-dub" trống trầm, loop 1.2s (2 nhịp)
    T = t(1.2)
    out = np.zeros_like(T)
    for beat in (0.0, 0.6):
        for off, a in ((0.0, 1.0), (0.17, 0.7)):
            s = beat + off
            m = T >= s
            tt = T[m] - s
            f = 52 * np.exp(-tt * 9) + 38
            out[m] += a * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 14)
    save("prologue_heart.wav", out, 0.9)


def horn():
    # kèn trận trầm đục: răng cưa 73Hz + quãng 5, tấn công chậm, lọc thấp, vang
    T = t(3.2)
    env = np.minimum(1, T / 0.5) * np.exp(-np.maximum(0, T - 2.2) * 3)
    out = np.zeros_like(T)
    for f, a in ((73.4, 1.0), (110.0, 0.5), (146.8, 0.3)):
        ph = 2 * np.pi * f * T * (1 + 0.003 * np.sin(2 * np.pi * 5 * T))
        out += a * sum(np.sin(k * ph) / k for k in range(1, 12))
    out = lowpass(out * env, 0.05)
    # vang xa
    d = int(0.23 * SR)
    out[d:] += 0.35 * out[:-d]
    save("prologue_horn.wav", out, 0.7)


def clang():
    # kim loại va chạm xa: các họa âm không điều hoà + tiếng xẹt, tắt nhanh, mờ do khoảng cách
    T = t(1.0)
    out = np.zeros_like(T)
    for f, a, dec in ((523, 1.0, 6), (1271, 0.6, 9), (1987, 0.4, 12), (2710, 0.3, 15), (3460, 0.2, 18)):
        out += a * np.sin(2 * np.pi * f * T) * np.exp(-T * dec)
    out += rng.normal(0, 1, len(T)) * np.exp(-T * 60) * 0.8
    out = lowpass(out, 0.25)
    d = int(0.09 * SR)
    out[d:] += 0.3 * out[:-d]
    save("prologue_clang.wav", out, 0.5)


def hiss():
    # tiếng rít thấp khi vết nứt lan: nhiễu lọc, quét tần, thêm gầm đất
    T = t(2.6)
    n = rng.normal(0, 1, len(T))
    sweep = 0.02 + 0.10 * (T / T[-1])
    y = np.zeros_like(n); acc = 0.0
    for i, v in enumerate(n):
        acc += sweep[i] * (v - acc); y[i] = acc
    rumble = np.sin(2 * np.pi * np.cumsum(30 + 10 * T) / SR) * 0.8
    env = np.minimum(1, T / 0.3) * np.exp(-np.maximum(0, T - 1.8) * 4)
    save("prologue_hiss.wav", (y * 3 + rumble) * env, 0.75)


def glitch():
    # tiếng hét bị bóp méo: formant giọng nam cắt vụn + bitcrush
    T = t(0.6)
    f0 = 140 + 40 * np.sin(2 * np.pi * 3 * T)
    ph = 2 * np.pi * np.cumsum(f0) / SR
    v = sum(np.sin(k * ph) * np.exp(-((k * 140 - 700) / 400) ** 2) for k in range(1, 20))
    gate = (np.floor(T * 40) % 3 != 1).astype(float)
    crushed = np.round(v * 4) / 4 * gate
    crushed += rng.normal(0, 0.3, len(T)) * (1 - gate)
    env = np.exp(-T * 2.5)
    save("prologue_glitch.wav", crushed * env, 0.7)


if __name__ == "__main__":
    for f in (drone, heart, horn, clang, hiss, glitch):
        f()
