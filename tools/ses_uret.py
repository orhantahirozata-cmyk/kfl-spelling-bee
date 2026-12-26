"""Kelime ve cümle seslerini üretir: python ses_uret.py <parça> <toplam>  (LJSpeech, kamu malı ses)"""
import sys, io, wave, subprocess, pathlib
import onnxruntime as ort
from piper_tts import PiperVoice, SynthesisConfig
root = pathlib.Path(__file__).parent
out = pathlib.Path(sys.argv[3]) if len(sys.argv) > 3 else root.parent / "src" / "ses"; out.mkdir(exist_ok=True)
k, n = int(sys.argv[1]), int(sys.argv[2])
v = PiperVoice.load(str(root / "voice" / "en_US-ljspeech-high.onnx"))
so = ort.SessionOptions(); so.intra_op_num_threads = 2
v.session = ort.InferenceSession(str(root / "voice" / "en_US-ljspeech-high.onnx"), so, providers=["CPUExecutionProvider"])
rows = [l.strip().split("|") for l in open(root / "kelimeler.txt", encoding="utf8") if "|" in l]
def yaz(text, path, scale):
    if path.exists(): return
    b = io.BytesIO()
    with wave.open(b, "wb") as w: v.synthesize_wav(text, w, syn_config=SynthesisConfig(length_scale=scale))
    subprocess.run(["ffmpeg","-v","error","-y","-i","-","-af","adelay=80,apad=pad_dur=0.15,loudnorm=I=-16:TP=-1.5","-ar","24000","-c:a","libopus","-b:a","28k",str(path)], input=b.getvalue(), check=True)
for w, _, _, s in rows[k::n]:
    yaz(f"Your word is: {w}.", out / f"{w}.ogg", 1.15)
    yaz(s, out / f"{w}_c.ogg", 1.05)
