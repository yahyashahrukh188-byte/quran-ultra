import json,glob,random,numpy as np,wave,os,sys
from scipy.signal import butter,sosfilt,stft,istft,lfilter,resample_poly
from scipy.linalg import solve_toeplitz
random.seed(4);rng=np.random.default_rng(4);FS=16000
def rd(f): w=wave.open(f);return np.frombuffer(w.readframes(w.getnframes()),'<i2').astype(np.float32)/32768
def wr(f,x): w=wave.open(f,'w');w.setparams((1,2,FS,0,'NONE',''));w.writeframes((np.clip(x,-1,1)*32767).round().astype('<i2').tobytes());w.close()
T=[json.loads(l) for g in 'DT' for k in(0,1) for l in open(f'{g}{k}.jsonl')]
def act(x): # level while speaking
    f=x[:len(x)//320*320].reshape(-1,320);e=np.sqrt((f**2).mean(1)+1e-12);return np.sqrt((e[e>np.percentile(e,40)]**2).mean())
pool=[rd(o['wav']) for o in random.sample([o for o in T if o['kind']=='clean'],60)]
def crowd(n,k=9): # many voices at once, each at its own loudness, heard across a room
    s=np.zeros(n,np.float32)
    for _ in range(k):
        y=np.concatenate([random.choice(pool)[::-1] if random.random()<.5 else random.choice(pool) for _ in range(6)]);a=rng.integers(0,max(1,len(y)-n)) if len(y)>n else 0;y=y[a:a+n];y=np.pad(y,(0,n-len(y)));s+=y/(act(y)+1e-6)*rng.uniform(.4,1)
    h=rng.normal(size=4000)*np.exp(-np.arange(4000)/900);s=np.convolve(s,h)[:n];h=sosfilt(butter(1,500,'low',fs=FS,output='sos'),rng.normal(size=n));return (s/act(s)+.35*h/h.std()).astype(np.float32)
def hiss(n): return sosfilt(butter(1,2500,'low',fs=FS,output='sos'),rng.normal(size=n)).astype(np.float32)
def whisper(x):
    o=np.zeros(len(x)+512);w=np.hanning(512);P=18;e=rng.normal(size=len(x)+512)
    for i in range(0,len(x)-512,128):
        s=x[i:i+512]*w;r=np.correlate(s,s,'full')[511:511+P+1];r[0]=r[0]*1.001+1e-9;a=solve_toeplitz(r[:P],r[1:P+1]);g=np.sqrt(max(r[0]-a@r[1:P+1],0)/512);o[i:i+512]+=lfilter([g],np.r_[1,-a],e[i:i+512]*w)
    o=o[:len(x)];return (o+.25*np.diff(o,prepend=0)).astype(np.float32)
def mumble(x): # blurred articulation: fast changes smeared, high sounds weak, small loudness changes
    f,t,Z=stft(x,FS,nperseg=400,noverlap=300);M=np.abs(Z);k=np.hanning(13);k/=k.sum();S=np.apply_along_axis(lambda m:np.convolve(m,k,'same'),1,M);M2=(M**.45)*(S**.55);roll=1/(1+(f/2600)**4)**.5
    return istft(M2*np.exp(1j*np.angle(Z))*roll[:,None],FS,nperseg=400,noverlap=300)[1][:len(x)].astype(np.float32)
SELF=10**(-70/20) # the noise a phone microphone makes by itself
def level(x,db): return x/act(x)*10**(db/20)
C={'soft':lambda x:level(x,-50)+SELF*hiss(len(x)),'whisper':lambda x:level(whisper(x),-48)+SELF*hiss(len(x)),'mumble':lambda x:level(mumble(x),-40)+SELF*hiss(len(x)),
 'busy10':lambda x:level(x,-30)+level(crowd(len(x)),-40),'busy5':lambda x:level(x,-34)+level(crowd(len(x)),-39),'busy0':lambda x:level(x,-36)+level(crowd(len(x)),-36),'softbusy':lambda x:level(mumble(x),-44)+level(crowd(len(x)),-52)}
os.makedirs('H',exist_ok=True)
for g,n in(('dev',20),('test',28)):
    by={}
    for o in T:
        if o['grp']==g: by.setdefault(o['wav'].rsplit('_',1)[0],[]).append(o)
    A=[k for k in by if '/A/' in k];B=[k for k in by if '/B/' in k];ks=random.sample(A,n//2)+random.sample(B,n-n//2);out=[]
    for k in ks:
        L=[o for o in by[k] if o['kind'] in('clean','omit','wrong','near')]
        for o in L:
            x=rd(o['wav'])
            for c,f in C.items(): p=f"H/{c}-{os.path.basename(o['wav'])}";wr(p,f(x));out.append({**o,'wav':'/tmp/bn/'+p,'cond':c})
            out.append({**o,'cond':'good'})
    for c in list(C)+['good']: open(f'H{g[0]}.{c}.jsonl','w').write('\n'.join(json.dumps(o,ensure_ascii=False) for o in out if o['cond']==c))
    print(g,len(out))
