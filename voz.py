import json,subprocess,os,urllib.request,wave
B='https://huggingface.co/rhasspy/piper-voices/resolve/main/pt/pt_BR/'
os.makedirs('out/voz',exist_ok=True)
got={}
for v in ['faber','cadu','jeff']:
    try:
        for ext in ['.onnx','.onnx.json']: urllib.request.urlretrieve(f'{B}{v}/medium/pt_BR-{v}-medium{ext}',f'{v}{ext}')
        got[v]=1
        try: urllib.request.urlretrieve(f'{B}{v}/medium/MODEL_CARD',f'out/card-{v}.txt')
        except Exception as e: open(f'out/card-{v}.txt','w').write('sem cartao '+str(e))
    except Exception as e: open(f'out/card-{v}.txt','w').write('falhou '+str(e))
UNITS={'stalkers','neutralizado','tucano','abatido','neblina','raio','trapaca','saiu','naPista','passou','desviou','cercado','escapuliu','sumiu','achado','avariado','armado','fantasma','furia','apagao','vila','galao','esquerda','direita','heli','baixa','voo','furou','ape','preso'}
SAY={'Night Stalkers':'Náit Istôlquers','Gripen':'Grípen','Interceptador':'Interceptador','SUV':'esse u vê','UFO':'UFO'}
def clip(v,text,dst):
    for a,b in SAY.items(): text=text.replace(a,b)
    subprocess.run(['python3','-m','piper','-m',f'{v}.onnx','-f','/tmp/a.wav','--length-scale','0.93'],input=text.encode(),check=True)
    subprocess.run(['ffmpeg','-loglevel','error','-y','-i','/tmp/a.wav','-af','adelay=60,highpass=f=420:p=2,lowpass=f=3100:p=2,acompressor=threshold=-24dB:ratio=6:attack=4:release=60:makeup=6,acrusher=bits=9:mix=0.35:mode=log,equalizer=f=1700:t=q:w=1:g=5,loudnorm=I=-15:TP=-1.5','-ac','1','-ar','22050','-b:a','32k',dst],check=True)
for k,kind,text in json.load(open('falas.json')):
    v='cadu' if kind in UNITS and 'cadu' in got else 'faber'
    clip(v,text,f'out/voz/{k}.mp3')
for v in got: clip(v,'Todas as unidades, suspeito em fuga pela rodovia, sentido norte.',f'out/amostra-{v}.mp3')
