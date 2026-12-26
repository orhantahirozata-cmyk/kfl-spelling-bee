import sys,re,pathlib,difflib
from faster_whisper import WhisperModel
d=pathlib.Path(sys.argv[2]); k,n=int(sys.argv[1]),int(sys.argv[3]); m=WhisperModel("base.en",device="cpu",compute_type="int8",cpu_threads=3)
L=pathlib.Path(sys.argv[4]).read_text().split()[k::n]; kotu=0
for w in L:
    g=" ".join(x.text for x in m.transcribe(str(d/f"{w}.ogg"),language="en",beam_size=1,without_timestamps=True)[0])
    s=re.sub(r"[^a-z ]","",g.lower()).strip(); s=re.sub(r"^.*?(word is|words|word)\s*","",s)
    if difflib.SequenceMatcher(None,s.replace(" ",""),w).ratio()<.75: kotu+=1; print(w,"->",g.strip())
print("KOTU",kotu,"/",len(L))
