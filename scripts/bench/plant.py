import json,random,numpy as np,wave,re,os,collections
from scipy.signal import butter,sosfilt,fftconvolve
random.seed(11);rng=np.random.default_rng(11);FS=16000
def rd(f): w=wave.open(f);return np.frombuffer(w.readframes(w.getnframes()),'<i2').astype(np.float32)/32768
def wr(f,x): w=wave.open(f,'w');w.setparams((1,2,FS,0,'NONE',''));w.writeframes((np.clip(x,-1,1)*32767).astype('<i2').tobytes());w.close()
q=json.load(open('/home/claude/quran-ultra/assets/data/quran.json'));C=[7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,112,78,118,64,77,227,93,88,69,60,34,30,73,54,45,83,182,88,75,85,54,53,89,59,37,35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,14,11,11,18,12,12,30,52,52,44,28,28,20,56,40,31,50,40,46,42,29,19,36,25,22,17,19,26,30,20,15,21,11,8,8,19,5,8,8,11,11,8,3,9,5,4,7,3,6,3,5,4,5,6]
off=[0]
for c in C: off.append(off[-1]+c)
def words(s,a,b): return [(a+i,n+1,w) for i in range(b-a+1) for n,w in enumerate(q['ayahs'][off[s-1]+a-1+i].split(' '))]
def phone(x):
    sos=butter(4,[140,rng.uniform(4200,7000)],'band',fs=FS,output='sos');n=int(FS*rng.uniform(.12,.35));h=rng.normal(size=n)*np.exp(-np.arange(n)/(n/5));h[0]=0;h=h/np.sqrt((h**2).sum())*rng.uniform(.15,.5);h[0]=1
    y=sosfilt(sos,fftconvolve(x,h)[:len(x)]);p=np.sqrt((y**2).mean());nz=rng.normal(size=len(y));nz=np.cumsum(nz);nz=sosfilt(butter(1,80,'high',fs=FS,output='sos'),nz);nz/=np.sqrt((nz**2).mean());y=y+nz*p*10**(-rng.uniform(14,28)/20);return (y/np.abs(y).max()*.6).astype(np.float32)
def join(*ps):
    o=ps[0];n=int(.012*FS)
    for p in ps[1:]:
        if len(o)<n or len(p)<n: o=np.concatenate([o,p]);continue
        r=np.linspace(0,1,n,dtype=np.float32);o=np.concatenate([o[:-n],o[-n:]*(1-r)+p[:n]*r,p[n:]])
    return o
norm=lambda w:re.sub('[^\u0621-\u064a]','',w)
def build(src,tag,degrade,kinds):
    R=[json.loads(l) for l in open(src)];man={}
    for f in (['c0','c1'] if tag=='A' else ['d0','d1']):
        for l in open(f'/tmp/bn/{f}.jsonl'): j=json.loads(l);man[j['wav']]=j
    good=[r for r in R if r['al'] and np.mean([x[2] for x in r['al']])>-.16 and min(x[2] for x in r['al'])>-.6]
    spk=lambda w:os.path.basename(w).split('-')[0];pool=collections.defaultdict(list)
    os.makedirs(f'/tmp/bn/{tag}',exist_ok=True);out=[]
    for r in good:
        m=man[r['wav']];W=words(m['surah'],m['from'],m['to'])
        if len(W)!=len(r['al']): continue
        r['W']=W;r['m']=m
        for i,(a,n,w) in enumerate(W): pool[spk(r['wav'])].append((r['wav'],i,w,r['al'][i]))
    for r in good:
        if 'W' not in r: continue
        x=rd(r['wav']);W=r['W'];al=r['al'];N=len(W);m=r['m'];sp=spk(r['wav']);grp=('dev' if hash2(sp)%2==0 else 'test') if tag=='A' else ('dev' if m['surah']%2==0 else 'test')
        def b(i): # boundary before word i
            if i<=0: return max(0,al[0][0]-60)
            if i>=N: return al[-1][1]+120
            return (al[i-1][1]+al[i][0])/2
        cut=lambda ms:int(ms*FS/1000)
        def emit(k,y,loc,cls,info=''):
            if degrade: y=phone(y)
            f=f"/tmp/bn/{tag}/{os.path.basename(r['wav'])[:-4]}_{k}.wav";wr(f,np.concatenate([np.zeros(4800,np.float32)+rng.normal(size=4800).astype(np.float32)*1e-4,y,rng.normal(size=16000).astype(np.float32)*1e-4]));out.append(dict(wav=f,surah=m['surah'],**{'from':m['from'],'to':m['to']},kind=k,locs=loc,grp=grp,info=info))
        emit('clean',x,[], '')
        for k in kinds:
            if k=='omit': i=random.randint(1,N-2);emit(k,join(x[:cut(b(i))],x[cut(b(i+1)):]),[W[i][:2]],'',W[i][2])
            elif k=='omit2': i=random.randint(1,N-3);emit(k,join(x[:cut(b(i))],x[cut(b(i+2)):]),[W[i][:2],W[i+1][:2]],'',W[i][2]+' '+W[i+1][2])
            elif k=='wrong':
                i=random.randint(1,N-2);c=[p for p in pool[sp] if norm(p[2])!=norm(W[i][2]) and p[3][1]-p[3][0]>280 and abs(len(norm(p[2]))-len(norm(W[i][2])))<=2]
                if not c: continue
                p=random.choice(c);z=rd(p[0])[cut(p[3][0]-20):cut(p[3][1]+20)];t=x[cut(al[i][0]):cut(al[i][1])];z=z*min(4,(np.sqrt((t**2).mean())+1e-4)/(np.sqrt((z**2).mean())+1e-4));emit(k,join(x[:cut(b(i))],z,x[cut(b(i+1)):]),[W[i][:2]],'',W[i][2]+' -> '+p[2])
            elif k=='near': # the most similar other word this voice has: same ending, most letters shared
                import difflib
                best=[]
                for i in range(1,N-1):
                    for p in pool[sp]:
                        a_,b_=norm(W[i][2]),norm(p[2])
                        if a_==b_ or len(a_)<4 or p[3][1]-p[3][0]<250: continue
                        best.append((difflib.SequenceMatcher(None,a_,b_).ratio(),i,p))
                if not best: continue
                best.sort(key=lambda t:-t[0]);s,i,p=random.choice(best[:3]);z=rd(p[0])[cut(p[3][0]-20):cut(p[3][1]+20)];t=x[cut(al[i][0]):cut(al[i][1])];z=z*min(4,(np.sqrt((t**2).mean())+1e-4)/(np.sqrt((z**2).mean())+1e-4));emit(k,join(x[:cut(b(i))],z,x[cut(b(i+1)):]),[W[i][:2]],'',W[i][2]+' -> '+p[2]+f' {s:.2f}')
            elif k=='order': i=random.randint(1,N-3);emit(k,join(x[:cut(b(i))],x[cut(b(i+1)):cut(b(i+2))],x[cut(b(i)):cut(b(i+1))],x[cut(b(i+2)):]),[W[i][:2],W[i+1][:2]],'',W[i][2]+' <> '+W[i+1][2])
    random.Random(3).shuffle(out)
    for k in range(2): open(f'/tmp/bn/{tag}{k}.jsonl','w').write('\n'.join(json.dumps(o,ensure_ascii=False) for o in out[k::2]))
    print(tag,len(good),collections.Counter((o['kind'],o['grp']) for o in out))
def hash2(s): return int(s)*7919%1009 if s.isdigit() else sum(map(ord,s))
build('/tmp/bn/clean6.out','A',False,['omit','wrong','near','order','omit2']);build('/tmp/bn/cleanB.out','B',True,['omit','wrong','near','order','omit2'])
