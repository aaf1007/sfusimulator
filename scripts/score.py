"""Original score and location effects for the one-minute campus tour.

Run with NumPy and SciPy. finish-film.mjs joins the mix to the silent render produced
by film.mjs. All note times below are in quarter notes at 96 bpm.
"""
import math
from pathlib import Path
import subprocess
import wave
import numpy as np
from scipy import signal

rng = np.random.default_rng(1182)
sr, beat, pi = 48000, .625, math.pi
out = Path('ref/tour')
out.mkdir(parents=True, exist_ok=True)
length = sr * 60
dry, send, ambience = (np.zeros((2, length), np.float32) for _ in range(3))


def clock(d):
    return np.arange(max(2, round(d * sr)), dtype=np.float32) / sr


def noise(t):
    return rng.normal(size=t.size).astype(np.float32)


def band(w, hz, kind='lowpass', n=2):
    sos = signal.butter(n, hz, kind, fs=sr, output='sos')
    return signal.sosfilt(sos, w).astype(np.float32)


def fade(t, attack=.009, release=.09):
    a = np.clip(t / attack, 0, 1)
    b = np.clip((t[-1]-t) / release, 0, 1)
    return a * a * (3-2*a) * b * b * (3-2*b)


def freq(k):
    return 440 * 2 ** ((k-69)/12)


def place(start, a, pan=0., wet=.1, track=dry):
    i = round(start * sr)
    if i >= length:
        return
    n = min(length-i, len(a))
    lo = max(0, -i)
    for j, gain in enumerate([math.cos((pan+1)*pi/4), math.sin((pan+1)*pi/4)]):
        wavelet = a[lo:n] * gain
        track[j, i+lo:i+n] += wavelet
        if wet:
            send[j, i+lo:i+n] += wavelet * wet


def piano(b, k, level, pan=None, damp=1., glass=False):
    hz = freq(k)
    ring = (1.46 * (285/hz)**.33 + .35) * damp
    t = clock(min(5.3, ring*2.71))
    w = np.zeros_like(t)
    for h, gain in enumerate([1.,.416,.17,.128,.064,.028,.021,.014], 1):
        f = h*hz*(1+.000081*h*h)
        ph = 2*pi*f*t
        pair = .638*np.sin(ph) + .362*np.sin(ph*1.00193+.21)
        w += gain*pair*np.exp(-t*(1.915+(h-1)*.726)/ring)
    if glass:
        w += .204*np.sin(2*pi*hz*2.019*t)*np.exp(-t*5.7)
        w += .093*np.sin(2*pi*hz*4.127*t)*np.exp(-t*8.3)
    hammer = band(noise(t), [545,2740], 'bandpass')
    w = np.tanh(w*1.13)*.86+hammer*.197*np.exp(-t*37)
    w *= level * fade(t,.005 if glass else .009,.23)
    if pan is None:
        pan = np.clip((k-65)*.021,-.41,.49)
    place(b*beat,w,pan,.29 if glass else .178)


def strings(b, k, level, pan, hold=4):
    t = clock(hold*beat+1.109)
    f = freq(k)
    lfo = np.sin(2*pi*(.41*t + .03*k))
    wav = np.zeros_like(t)
    for detune in [-.0032,.00032,.0022]:
        p = 2*pi*(f*t*(1+detune)+rng.uniform(0,1))+.269*lfo
        wav += .419*np.sin(p)+.11*np.sin(2*p)+.048*np.sin(3*p)
    wav *= 1+.121*lfo
    place(b*beat-.126,level*wav*fade(t,.571,1.138),pan,.318)


def bass(b, k, d, gain=.108):
    t = clock(d*beat+.227)
    p = 2*pi*freq(k)*t
    w = np.sin(p)+.317*np.sin(p*2+.11)+.172*np.sin(p*3-.28)*np.exp(-t*4)
    a = (1+.455*np.exp(-8*t))*np.exp(-.283*t)
    place(b*beat+.028,.91*gain*w*a*fade(t,.036,.261),0,.011)


def kick(b, level):
    t = clock(.589)
    p = 2*pi*(51*t+2.7*(1-np.exp(-37*t))+.117*(1-np.exp(-240*t)))
    w = np.tanh(1.66*np.sin(p)*np.exp(-10.8*t))
    w += .27*band(noise(t),[1332,3563],'bandpass')*np.exp(-t*137)
    place(b*beat,level*w*fade(t,.0015,.079),0,.036)


def rim(b, level):
    t = clock(.364)
    brush = band(noise(t),[1384,5086],'bandpass')*np.exp(-t*19.2)
    body = np.sin(2*pi*(224*t+.093*(1-np.exp(-125*t))))*np.exp(-t*39)
    click = np.sin(2*pi*936*t)*np.exp(-t*61)
    place(b*beat+.022,level*(.613*body+.337*click+1.359*brush)*fade(t,.002,.037),-.092,.189)


def tick(b, level, open_note=False):
    t = clock(.291 if open_note else .12)
    w = band(noise(t),[6342,12300],'bandpass')*np.exp(-t*(21 if open_note else 53))
    place(b*beat+rng.uniform(.001,.012),w*level*fade(t,.0027,.014),rng.uniform(-.42,.41),.072)


# Chords use a bass pedal with close voicings in the middle register.
G = [31,50,59,62,66,69]
A = [33,52,57,61,66,71]
F = [30,49,57,61,64,69]
B = [35,54,57,62,66,73]
E = [28,50,55,59,62,66]
D = [26,50,57,61,64,66]
Ds = [30,50,57,62,64,69]
As = [33,52,55,59,62,69]
sequence = [G,A,F,B, G,Ds,E,As, D,Ds,G,A, F,B,E,As, G,A,F,B, G,A,D,D]
for bar,chord in enumerate(sequence):
    root,*keys=chord
    start=4*bar
    passing = bar in (3,7,11,15,19,21)
    full = 2<=bar<=8 or 15<=bar<=20
    if bar==23:
        continue
    for j,k in enumerate(keys):
        if j in (0,1,3):
            strings(start,k,.0175 if full else .0134,(-.6,.223,.337,.686)[j],7 if bar==22 else 4)
        if j<4 or bar in (0,7,14,17,22):
            piano(start+.018*j,k,.037+.007*rng.random(),damp=1.24 if bar==22 else .833)
    if full:
        bass(start,root,2.01)
        bass(start+2.54,root+(7 if passing else 12),.945,.072)
        piano(start+1.532,keys[1],.033,-.17,.53)
        piano(start+2.551,keys[3],.031,.16,.66)
        kick(start,.212)
        if bar%2==0:
            kick(start+1.54,.117)
        kick(start+2.505,.165)
        if bar==15 or bar==19:
            kick(start+3.55,.085)
        for p in [1,3]:
            rim(start+p,.087 if p==3 else .072)
        for j in range(8):
            off = j%2
            tick(start+j*.5+off*.042, (.037 if off else .024)*rng.uniform(.77,1.112), j==7 and passing)
    else:
        bass(start,root,6 if bar==22 else 3.227,.071 if bar<2 else .091)
        if 8<bar<=14:
            kick(start,.094)
            rim(start+3,.046)
            tick(start+1.52,.0173)
            tick(start+2.55,.016)
        if bar!=22:
            piano(start+1.55,keys[-2],.029,.315,.762,True)
            piano(start+2.525,keys[1],.031,-.44,.7)
# Melody, with a two-note pickup repeated in the last section.
melody=[
 (0.322,74),(1.039,78),(2.509,81),(3.282,78),(4.744,76),(6.01,73),(7.034,74),
 (8,73),(9.543,69),(10.55,76),(11.25,73),(12.522,71),(14.01,66),(15.037,69),
 (16.307,74),(17.053,78),(18.534,83),(19.51,81),(20.005,78),(21.508,76),(22.45,74),
 (24,71),(25.286,66),(25.811,67),(26.56,71),(27.03,74),(28.58,76),(30.072,73),
 (32.01,69),(33.513,66),(34.296,64),(36.061,69),(37.537,73),(38.294,74),
 (40.03,71),(41.019,74),(42.545,78),(43.504,81),(44.045,76),(46.008,73),
 (48.538,69),(49.252,73),(50.057,76),(51.508,74),(52.01,71),(54.505,66),
 (56.009,67),(56.744,71),(57.521,74),(58.515,78),(59.286,74),(60.01,76),(61.554,81),(62.545,76),
 (64.321,74),(65.034,78),(66.543,81),(67.271,78),(68.743,76),(70.011,73),(71.03,74),
 (72.068,76),(73.061,81),(74.513,85),(75.042,81),(76.511,78),(77.25,74),(78.017,71),
 (80.518,74),(81.523,78),(82.114,83),(83.28,81),(84.012,76),(85.55,73),(87.046,69),
 (88.02,74),(89.533,69),(90.544,66),(91.508,64),(92.051,62),(92.104,74)]
for j,(b,key) in enumerate(melody):
    vel=.063 if j%3 else .076
    if 31<b<60:
        vel*=.88
    if b>89:
        vel*=.78
    piano(b,key,vel,.07,1.48 if b>87 else 1.106,True)
    if b<31 or 62<b<87:
        piano(b+.759,key,.0148,(-1)**j*.61,.619,True)
        if j%4==1:
            piano(b+1.506,key,.009,(-1)**(j+1)*.47,.5534,True)


def air(start, end, low, high, level, pan, smooth=.55):
    t=clock(end-start)
    w=band(noise(t),[low,high],'bandpass')
    w *= (.85+.09*np.sin(2*pi*(t*.719+pan))+.051*np.sin(2*pi*.58*t))
    w *= level*fade(t,smooth,smooth)/max(.001,np.std(w))
    place(start,w,pan,0,ambience)


def call(start, pitches, pan, gain):
    for i,(a,b) in enumerate(pitches):
        t=clock(.115)
        x=t/.115
        w=np.sin(2*pi*(t*a+.5*(b-a)/.115*t*t+.185*np.sin(x*7.1)))
        place(start+.159*i,gain*w*fade(t,.037,.074),pan,.477,ambience)


for side in [-.757,.757]:
    air(0,22.97,95,772,.0039,side)
    air(3.421,7.614,824,5202,.0033,side)
    air(12.371,18.67,320,1685,.00206,side)
    air(22.932,26.314,416,3160,.00251,side)
    air(26.137,42.367,86,342,.00151,side)
    air(42.042,58.98,96,683,.00327,side)
    air(44.807,47.791,762,6198,.0073,side,.356)
    air(47.496,50.38,2715,8768,.0056,side,.367)
    air(49.954,52.693,273,2970,.0029,side)
call(3.998,[(2260,3145),(2865,2031), (2210,2812)],-.53,.0094)
call(7.887,[(2603,3273),(3207,2722)],.491,.008)
call(20.986,[(2542,1977),(2655,2972)],.42,.0073)
call(23.901,[(2415,3121),(3104,2276)],-.73,.0082)
call(53.612,[(2483,2967),(3067,2165)],.51,.0058)

# Match the two moving camera shots and let the floor change from
# rough garden paving to the more reverberant tiled concourse.
for start,dist,vol in [(3.75,7.69,.043),(12.5,9.104,.044)]:
    duration=3.75
    stride=1.395+.145*np.clip((dist/duration-1.27)/1.67,0,1)
    speed=dist/duration
    for k,offset in enumerate(np.arange(.051,dist,stride/2)):
        t=clock(.247)
        a=np.sin(2*pi*(93*t+.932*(1-np.exp(-28*t))))*np.exp(-32*t)
        w=band(noise(t),[835,3620],'bandpass')*np.exp(-33*t)
        step=(a+w*.711)*fade(t,.002,.057)
        place(start+offset/speed,step*vol,(-1)**k*.17,.116 if start<10 else .373,ambience)
for j in range(194):
    t=clock(.063)
    d=rng.uniform(47.532,50.089)
    f=rng.uniform(972,2907)
    v=rng.uniform(.002,.012)
    a=np.sin(2*pi*f*t*(1+t*.96))*np.exp(-t*107)*v*fade(t,.0017,.012)
    place(d,a,rng.uniform(-1,1),.16,ambience)
for b in [8,16,31,40,60,76,88]:
    t=clock(1.45)
    w=band(noise(t),[1795,6686],'bandpass')*fade(t,1.306,.396)
    place(b*beat-1.11,w*.022,rng.uniform(-.4,.4),.251)

# Stereo early reflections and two independent diffuse tails.
mix=dry+ambience
for i in range(2):
    t=clock(2.99)
    impulse=band(noise(t),[145,6200],'bandpass')*np.exp(-2.9*t)*fade(t,.093,.636)
    impulse*=.934/np.linalg.norm(impulse)
    for at,weight in [(.031,.367),(.0431,.241),(.069,.197),(.083,.143),(.121,.096)]:
        impulse[round(sr*(at+rng.uniform(-.006,.006)))]+=weight
    mix[i]+=signal.fftconvolve(send[i]+.423*send[1-i],impulse)[:length]
    mix[i]=band(mix[i],29,'highpass')
env=fade(clock(60),.291,2.014)
mix=1.164*np.tanh(1.641*mix)*env
mix *= .886/max(.001,np.max(np.abs(mix)))
assert np.isfinite(mix).all()
with wave.open(str(out/'music.wav'),'wb') as stream:
    stream.setnchannels(2)
    stream.setsampwidth(2)
    stream.setframerate(sr)
    stream.writeframes(np.rint(mix.T*32767).astype('<i2').tobytes())
print('Stereo 48 kHz', float(20*np.log10(np.sqrt(np.mean(mix**2)))), 'dB RMS')
