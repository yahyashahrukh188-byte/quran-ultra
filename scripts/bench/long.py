import subprocess,json,numpy as np,os,concurrent.futures as cf,sys
g={};src=open('/tmp/bn/plant.py').read();pre=src[:src.index('def join')];exec(pre,g)
off,wr,phone,rng=g['off'],g['wr'],g['phone'],g['rng']
J=[('ghamdi',67,1,30),('ajamy',18,1,31),('shatri',55,1,78),('ayyoub',36,1,45),('neana',2,1,32),('ghamdi',12,1,25),('shatri',3,100,125),('ajamy',78,1,40),('ayyoub',19,1,50),('neana',56,1,70)]
def one(a):
    n,s,x=a;f=f'/tmp/bn/l-{n}-{s}-{x}.mp3';subprocess.run(['curl','-sL','-m','60','--retry','2','-o',f,f'https://raw.githubusercontent.com/Raf0707/q7h_{n}/HEAD/{s:03d}/{s:03d}{x:03d}.mp3'])
    p=subprocess.run(['ffmpeg','-loglevel','error','-i',f,'-ac','1','-ar','16000','-f','s16le','-'],capture_output=True).stdout;os.remove(f);return np.frombuffer(p,'<i2').astype(np.float32)/32768
out=[];ex=cf.ThreadPoolExecutor(8);T=0
for n,s,a,b in J:
    ps=list(ex.map(one,[(n,s,x) for x in range(a,b+1)]));bad=[a+i for i,p in enumerate(ps) if len(p)<8000]
    y=np.concatenate([np.concatenate([p,np.zeros(int(16000*rng.uniform(.15,.9)),np.float32)]) for p in ps]);y=phone(y);f=f'/tmp/bn/long-{n}-{s}.wav';wr(f,y);T+=len(y)/16000;print(n,s,round(len(y)/16000/60,1),'min missing',bad);out.append(dict(wav=f,surah=s,**{'from':a,'to':b},kind='clean',locs=[],grp='x',info=''))
for k in(0,1): open(f'/tmp/bn/L{k}.jsonl','w').write('\n'.join(json.dumps(o) for o in out[k::2]))
print(T/60)
