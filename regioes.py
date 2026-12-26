import gzip,csv,struct,io,math,urllib.request,ipaddress,os
C=[l.strip().split('|') for l in open('cidades.txt') if l.strip()]
P=[(float(a),float(b)) for _,_,a,b in C]
data=None
for m in ('2026-12','2026-11'):
    try:
        data=urllib.request.urlopen(urllib.request.Request(f'https://download.db-ip.com/free/dbip-city-lite-{m}.csv.gz',headers={'User-Agent':'Mozilla/5.0'})).read(); break
    except Exception as e: print(m,e)
memo={}
def near(la,lo):
    k=(la,lo)
    if k not in memo: memo[k]=min(range(len(P)),key=lambda i:(P[i][0]-la)**2+((P[i][1]-lo)*math.cos(math.radians(la)))**2)
    return memo[k]
v4,v6=[],[]
def add(L,s,i):
    if not L or L[-1][1]!=i: L.append((s,i))
end4=end6=0; tests=[]; n=0
for r in csv.reader(io.TextIOWrapper(gzip.GzipFile(fileobj=io.BytesIO(data)),'utf-8')):
    a,b,_,cc,st,city,la,lo=r[:8]; six=':' in a
    i=near(round(float(la),2),round(float(lo),2)) if cc=='BR' else 255
    if i<255: n+=1
    if six: add(v6,int(ipaddress.IPv6Address(a))>>80,i)
    else:
        add(v4,int(ipaddress.IPv4Address(a)),i)
    if cc=='BR' and n%9001==0: tests.append((a,city,i))
# IPv6: o mesmo prefixo de 48 bits pode repetir; fica o ultimo
d={}
for s,i in v6: d[s]=i
v6=sorted(d.items()); o=[]
for s,i in v6:
    if not o or o[-1][1]!=i: o.append((s,i))
v6=o
os.makedirs('out',exist_ok=True)
raw=struct.pack('<II',len(v4),len(v6))+b''.join(struct.pack('<I',s) for s,_ in v4)+bytes(i for _,i in v4)+b''.join(struct.pack('<Q',s)[:6] for s,_ in v6)+bytes(i for _,i in v6)
open('out/regioes.bin','wb').write(gzip.compress(raw,9))
open('out/info.txt','w').write(f'{len(v4)} {len(v6)} br={n} cru={len(raw)}\n'+'\n'.join(f'{a}|{c}|{C[i][0]}' for a,c,i in tests))
