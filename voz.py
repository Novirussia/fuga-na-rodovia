import json,os,subprocess
import numpy as np
def pcm(f): return np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-i',f,'-f','f32le','-ac','1','-ar','16000','-'],capture_output=True,check=True).stdout,np.float32)
from faster_whisper import WhisperModel
os.makedirs('out/voz',exist_ok=True)
m=WhisperModel('small',device='cpu',compute_type='int8'); o=[]
for k,kind,t in json.load(open('falas.json')):
    s,_=m.transcribe(pcm(f'voz/{k}.mp3'),language='pt'); o.append([kind,t,' '.join(x.text.strip() for x in s)])
json.dump(o,open('out/ouvido.json','w'),ensure_ascii=False)
