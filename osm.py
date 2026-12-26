import json,time,urllib.request,urllib.parse,os,re,collections
C=[l.strip().split('|') for l in open('cidades.txt') if l.strip()]
HOSTS=['https://overpass-api.de/api/interpreter','https://overpass.private.coffee/api/interpreter','https://overpass.kumi.systems/api/interpreter']
def ask(q):
    for t in range(6):
        h=HOSTS[t%3]
        try:
            r=urllib.request.Request(h,data=urllib.parse.urlencode({'data':q}).encode(),headers={'User-Agent':'fuga-na-rodovia/1.0 (github.com/Novirussia/fuga-na-rodovia)'})
            return json.load(urllib.request.urlopen(r,timeout=110))['elements']
        except Exception as e:
            print('  tentativa',t,h[8:30],str(e)[:70],flush=True); time.sleep(6+6*t)
    return None
def kind(t):
    if t.get('natural')=='beach': return 'praia'
    if t.get('man_made')=='lighthouse': return 'farol'
    if t.get('leisure')=='stadium' or t.get('building')=='stadium': return 'estadio'
    if t.get('historic') in('fort','castle','citywalls') : return 'forte'
    if t.get('amenity')=='theatre': return 'teatro'
    if t.get('tourism')=='museum': return 'museu'
    if t.get('amenity')=='marketplace': return 'mercado'
    if t.get('amenity')=='place_of_worship' or t.get('building') in('church','cathedral') or t.get('historic')=='church': return 'igreja'
    if t.get('historic') in('monument','memorial'): return 'monumento'
    if t.get('man_made')=='bridge' or t.get('bridge') : return 'ponte'
    if t.get('leisure') in('park','garden','nature_reserve'): return 'parque'
    if t.get('tourism')=='viewpoint': return 'mirante'
    if t.get('tourism') in('attraction','zoo','aquarium'): return 'ponto'
KEYS=['name','name:pt','wikidata','wikipedia']
out={}; os.makedirs('out',exist_ok=True); log=open('out/log.txt','w')
for i,(n,u,la,lo) in enumerate(C):
    a=f'(around:13000,{la},{lo})'
    q=f'''[out:json][timeout:90];(nwr{a}[wikidata][name][natural=beach];nwr{a}[wikidata][name][leisure~"^(stadium|park|garden|nature_reserve)$"];nwr{a}[wikidata][name][historic~"^(monument|memorial|fort|castle|church|citywalls)$"];nwr{a}[wikidata][name][tourism~"^(attraction|museum|viewpoint|zoo|aquarium)$"];nwr{a}[wikidata][name][amenity~"^(theatre|marketplace|place_of_worship)$"];nwr{a}[wikidata][name][man_made~"^(lighthouse|bridge)$"];nwr{a}[name][natural=beach];nwr{a}[name][leisure=stadium];nwr{a}[name][tourism~"^(attraction|viewpoint)$"];);out tags;'''
    p=ask(q); time.sleep(2)
    w=ask(f'[out:json][timeout:90];way(around:7000,{la},{lo})[highway~"^(trunk|primary|secondary)$"][name];out tags;'); time.sleep(2)
    best={}
    for e in p or []:
        t=e['tags']; k=kind(t); nm=t.get('name:pt') or t['name']
        if not k or not 4<=len(nm)<=36: continue
        s=2*sum(x.startswith('name:') for x in t)+(4 if 'wikidata' in t else 0)+(4 if 'wikipedia' in t else 0)+(1 if e['type']!='node' else 0)+(2 if k in('praia','farol','forte','estadio','ponte') else 0)
        if nm not in best or best[nm][0]<s: best[nm]=(s,k,nm)
    pick=[];per=collections.Counter()
    for s,k,nm in sorted(best.values(),reverse=True):
        if per[k]>=2: continue
        per[k]+=1; pick.append([k,nm])
        if len(pick)==7: break
    av=collections.Counter()
    for e in w or []:
        nm=e['tags']['name']
        if re.match(r'^(Avenida|Rua|Rodovia|Estrada|Via|Marginal|Alameda|Boulevard|Eixo|Beira)',nm) and len(nm)<=38: av[nm]+=2 if nm.startswith('Avenida') else 1
    out[i]={'l':pick,'a':[x for x,_ in av.most_common(5)]}
    print(i,n,len(p or []),len(w or []),pick[:3],flush=True); log.write(f'{n}|{u}|{pick}|{out[i]["a"]}\n'); log.flush()
    json.dump(out,open('out/lugares.json','w'),ensure_ascii=False)
