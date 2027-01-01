import json,sys,subprocess,os
from score import near
def run(files,old=False):
    R=[]
    for f in files: R+= [json.loads(l) for l in open(f)]
    return R
def ev(f,tag='evn'):
    subprocess.run(['node',f'/tmp/v1/{tag}.mjs','/tmp/bn/h.ev','0',f],check=True);return [json.loads(l) for l in open('/tmp/bn/h.ev')]
Q=json.load(open('/home/claude/quran-ultra/assets/data/quran.json'))
def main(g,suf,conds):
    for c in conds:
        f=f'/tmp/bn/H{g}.{c}.{suf}'
        if not os.path.exists(f) or not os.path.getsize(f): continue
        raw={}
        for l in open(f):
            o=json.loads(l);raw[o['wav'],o['kind']]=len({(e['ayah'],e['word']) for e in o['rec'] if e['kind']=='at'})
        E=ev(f);ref=REF
        cl=[o for o in E if o['kind']=='clean'];bad=[o for o in E if o['kind']!='clean']
        fol=sum(min(1,raw[o['wav'],o['kind']]/max(1,ref[os.path.basename(o['wav']).split('-',0)[0].replace(c+'-','',1),o['kind']])) for o in cl)/max(1,len(cl))
        hit=sum(any(near(e[2],o,None) and not e[7] for e in o['ev']) for o in bad);fa=sum(any(not e[7] for e in o['ev']) for o in cl);nf=sum(len([e for e in o['ev'] if not e[7]]) for o in cl)
        stray=sum(any(not near(e[2],o,None,2) and not e[7] for e in o['ev']) for o in bad)
        print(f"{c:9}{suf:8} followed {fol:5.0%}  caught {hit}/{len(bad)} {hit/max(1,len(bad)):.0%}  clean with false {fa}/{len(cl)} ({nf} words)  stray {stray}/{len(bad)}")
g=sys.argv[1];REF={}
for l in open(f'/tmp/bn/H{g}.good.base'):
    o=json.loads(l);REF[os.path.basename(o['wav']),o['kind']]=len({(e['ayah'],e['word']) for e in o['rec'] if e['kind']=='at'})
if __name__=='__main__': main(g,sys.argv[2],['good','soft','whisper','mumble','busy10','busy5','busy0','softbusy','tiny','tinyup'])
