# Banda sonora de 30 s, 120 BPM, La menor; efectos en la misma tonalidad y grilla
import numpy as np, wave, sys

SR = 48000; BPM = 120; B = 60 / BPM; DUR = 30.0
N = int(SR * DUR); rng = np.random.default_rng(7)
L = np.zeros(N); R = np.zeros(N)
fx = np.zeros(N)  # bus de efectos (mono, va a reverb)

def mtof(m): return 440 * 2 ** ((m - 69) / 12)
def add(buf, x, t, gain=1.0):
    i = int(t * SR); j = min(N, i + len(x))
    if i < N: buf[i:j] += gain * x[: j - i]
def env(n, a=0.005, d=0.3, curve=4):
    t = np.arange(n) / SR
    e = np.minimum(1, t / max(a, 1e-4)) * np.exp(-curve * t / d)
    return e
def lp(x, fc):  # filtro paso bajo de un polo, aplicado dos veces
    a = np.exp(-2 * np.pi * fc / SR); y = x.copy()
    for _ in range(2):
        z = np.zeros_like(y); acc = 0.0
        # vectorizado aproximado por bloques: usar lfilter manual
        from itertools import accumulate
        y = np.array(list(accumulate(y, lambda p, v: a * p + (1 - a) * v)))
    return y

def kick(g=1.0):
    n = int(0.35 * SR); t = np.arange(n) / SR
    f = 45 + 90 * np.exp(-t * 30); ph = 2 * np.pi * np.cumsum(f) / SR
    return g * np.sin(ph) * np.exp(-t * 9)
def hat(g=1.0):
    n = int(0.06 * SR); x = rng.standard_normal(n); x = x - lp(x, 6000)
    return g * x * np.exp(-np.arange(n) / SR * 70)
def clap(g=1.0):
    n = int(0.25 * SR); x = rng.standard_normal(n); x = lp(x, 3500) - lp(x, 900)
    e = np.exp(-np.arange(n) / SR * 18)
    return g * x * e * 2.2
def pluck(m, dur=0.25, g=1.0):
    n = int(dur * SR); t = np.arange(n) / SR; f = mtof(m)
    x = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(4 * np.pi * f * t) + 0.12 * np.sin(6 * np.pi * f * t)
    return g * x * env(n, 0.003, dur, 5)
def bass(m, dur, g=1.0):
    n = int(dur * SR); t = np.arange(n) / SR; f = mtof(m)
    x = np.tanh(1.6 * np.sin(2 * np.pi * f * t)) + 0.3 * np.sin(np.pi * f * t)
    e = np.minimum(1, t / 0.004) * np.minimum(1, (dur - t) / 0.02) * (0.65 + 0.35 * np.exp(-t * 8))
    return g * x * e
def pad(ms, dur, g=1.0):
    n = int(dur * SR); t = np.arange(n) / SR; x = np.zeros(n)
    for m in ms:
        for det in (-0.06, 0.06):
            f = mtof(m + det); x += np.sin(2 * np.pi * f * t) + 0.2 * np.sin(4 * np.pi * f * t)
    e = np.minimum(1, t / 0.25) * np.minimum(1, (dur - t) / 0.3)
    return g * x * e / len(ms)
def whoosh(dur, g=1.0):  # ruido que crece hacia el corte
    n = int(dur * SR); x = rng.standard_normal(n); x = lp(x, 2500) - lp(x, 300)
    e = (np.arange(n) / n) ** 2.5
    return g * x * e
def blip(m, g=1.0):
    n = int(0.18 * SR); t = np.arange(n) / SR
    return g * np.sin(2 * np.pi * mtof(m) * t) * np.exp(-t * 22)

# acordes por compás (2 s): Am F C G
CH = [(57, 60, 64), (53, 57, 60), (48, 55, 64), (55, 59, 62)]
ROOT = [45, 41, 48, 43]
ARP = [[69, 72, 76, 72], [65, 69, 72, 69], [67, 72, 76, 72], [67, 71, 74, 71]]

drop = 3.0
BREAK = (14.0, 16.5)  # pausa antes de revelar el simulador
for bar in range(15):
    t0 = bar * 2 * B * 2 / 2 * 1  # 2 s por compás
    t0 = bar * 2.0
    c = bar % 4
    # pad siempre (más suave en el gancho)
    add(L, pad(CH[c], 2.05, 0.10 if t0 < drop else 0.14), t0); add(R, pad(CH[c], 2.05, 0.10 if t0 < drop else 0.14), t0)
    for b in range(4):
        tb = t0 + b * B
        if tb >= 29.0: continue
        brk = BREAK[0] <= tb < BREAK[1]
        if brk:
            if b in (0, 2):
                k = kick(0.4); add(L, k, tb); add(R, k, tb)
        elif tb < drop:
            # gancho: latido grave y zumbido "1X" en cada pulso
            k = kick(0.55); add(L, k, tb); add(R, k, tb)
        else:
            k = kick(0.85); add(L, k, tb); add(R, k, tb)
            h = hat(0.12); add(L, h, tb + B / 2, 0.8); add(R, h, tb + B / 2, 1.0)
            if b in (1, 3):
                cl = clap(0.22); add(L, cl, tb); add(R, cl, tb); add(fx, cl, tb, 0.5)
            for e8 in range(2):
                bb = bass(ROOT[c] - 12 + (12 if e8 else 0), B / 2 - 0.01, 0.2)
                add(L, bb, tb + e8 * B / 2); add(R, bb, tb + e8 * B / 2)
        # arpegio de semicorcheas desde el drop
        if tb >= drop and not brk:
            for s in range(2):
                m = ARP[c][(b * 2 + s) % 4]
                p = pluck(m, 0.22, 0.07)
                pan = 0.35 if s else -0.35
                add(L, p, tb + s * B / 2, 1 - pan); add(R, p, tb + s * B / 2, 1 + pan); add(fx, p, tb + s * B / 2, 0.6)

# gancho: zumbido de máquina (A1 = 55 Hz) que crece con el desbalance, 0.4–3.0 s
n = int(2.6 * SR); t = np.arange(n) / SR
hum = (np.sin(2 * np.pi * 55 * t) + 0.5 * np.sin(2 * np.pi * 110 * t) + 0.25 * np.sin(2 * np.pi * 220 * t))
hum *= np.minimum(1, t / 1.8) * (0.7 + 0.3 * np.sin(2 * np.pi * 4 * t)) * np.minimum(1, (2.6 - t) / 0.15)
add(L, hum, 0.4, 0.10); add(R, hum, 0.4, 0.10)
# golpe tonal al aparecer el texto del gancho (A4)
add(L, blip(69, 0.12), 0.25); add(R, blip(69, 0.12), 0.25); add(fx, blip(69, 0.12), 0.25)

# transiciones: whoosh hacia cada corte, con su impacto en el corte
for cut in (3.0, 6.0, 10.5, 14.0, 16.5, 20.5, 23.5, 26.5):
    w = whoosh(1.0 if cut != 16.5 else 2.5, 0.06 if cut not in (3.0, 16.5) else 0.09); st = 1.0 if cut != 16.5 else 2.5; add(L, w, cut - st, 0.9); add(R, w, cut - st, 1.1); add(fx, w, cut - st, 0.5)
# montaje: blips en La a cada corte interno
for cut, m in ((24.5, 76), (25.5, 81), (6.5, 69), (7.0, 72), (7.5, 76)):
    add(L, blip(m, 0.07), cut); add(R, blip(m, 0.07), cut); add(fx, blip(m, 0.07), cut)
# clic del cursor en rayos X (7.0 s)
cl = hat(0.10); add(L, cl, 17.5); add(R, cl, 17.5)
# final: acorde de La menor sostenido
fin = pad((57, 60, 64, 69), 2.0, 0.16); add(L, fin, 28.0); add(R, fin, 28.0); add(fx, fin, 28.0, 0.4)
add(L, pluck(81, 1.2, 0.08), 28.0); add(R, pluck(81, 1.2, 0.08), 28.0); add(fx, pluck(81, 1.2, 0.08), 28.0)

add(L, pluck(81, 0.9, 0.07), 14.0); add(R, pluck(81, 0.9, 0.07), 14.0); add(fx, pluck(81, 0.9, 0.07), 14.0)
# reverb (IR de ruido exponencial, 1.6 s)
ir_n = int(1.6 * SR); ir = rng.standard_normal(ir_n) * np.exp(-np.arange(ir_n) / SR * 3.5); ir = lp(ir, 5000); ir /= np.abs(ir).sum() / 6
def conv(x, h):
    m = len(x) + len(h); nf = 1 << (m - 1).bit_length()
    return np.fft.irfft(np.fft.rfft(x, nf) * np.fft.rfft(h, nf), nf)[: len(x)]
irR = np.roll(ir, 97)
L += 0.22 * conv(fx + 0.15 * L, ir); R += 0.22 * conv(fx + 0.15 * R, irR)

# master: fundido final, normalización y limitador suave
fade = np.ones(N); fs = int(0.8 * SR); fade[-fs:] = np.linspace(1, 0, fs) ** 1.5
L *= fade; R *= fade
pk = max(np.abs(L).max(), np.abs(R).max()); L /= pk; R /= pk
L = np.tanh(1.4 * L) / np.tanh(1.4) * 0.89; R = np.tanh(1.4 * R) / np.tanh(1.4) * 0.89
out = (np.stack([L, R], 1) * 32767).astype(np.int16)
with wave.open(sys.argv[1] if len(sys.argv) > 1 else 'music.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(out.tobytes())
print('ok', out.shape)
