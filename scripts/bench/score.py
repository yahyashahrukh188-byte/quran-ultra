import json,sys,collections
def load(t): return [json.loads(l) for k in (0,1) for l in open(f'/tmp/bn/E{k}.{t}')]
MEM={'omitted_word','wrong_word','added_word','skipped_ayah','repeated_word','word_order','skipped_ayat'}
def app(e):
    s,c,loc,p=e[:4];m=c in MEM or 'skip' in c
    if s=='confirmed' and m: return 1
    if s=='uncertain' and c=='wrong_word': return 1 if p>=.93 else .5 if p>=.7 else 0
    if s=='uncertain' and c=='omitted_word': return .5 if p>=.9 else 0
    return 0
def near(loc,o,seq,tol=1):
    a=loc%1000000//1000;w=loc%1000
    for la,lw in o['locs']:
        if a==la and abs(w-lw)<=tol: return True
        if abs(a-la)==1 and (w<=1 or lw<=1): return True
    return False
def rep(R,f,name,grp=None,lvl=.5,show=True):
    T=collections.Counter();H=collections.Counter();fa=collections.Counter();n=collections.Counter()
    for o in R:
        if grp and o['grp']!=grp: continue
        S='A' if '/A/' in o['wav'] else 'B'
        ev=[e for e in o['ev'] if f(e)>=lvl]
        T[S,o['kind']]+=1;n[S]+=1
        H[S,o['kind']]+= (len(ev)>0) if o['kind']=='clean' else any(near(e[2],o,None) for e in ev)
        if o['kind']!='clean': fa[S]+=any(not near(e[2],o,None,2) for e in ev)
    for S in 'AB':
        ks=['omit','omit2','wrong','near','order'];print(f"{name:14}{grp or '':5}{S} caught {sum(H[S,k] for k in ks)/max(1,sum(T[S,k] for k in ks)):.1%} "+' '.join(f"{k} {H[S,k]}/{T[S,k]}" for k in ks)+f" | false on clean {H[S,'clean']}/{T[S,'clean']} | stray {fa[S]}/{n[S]-T[S,'clean']}")
if __name__=='__main__':
    for t in sys.argv[1:]:
        R=load(t)
        for g in (None,): rep(R,lambda e:float(e[0]=='confirmed' and e[1] in MEM),t+' conf');rep(R,app,t+' app');rep(R,app,t+' app red',lvl=1);rep(R,lambda e:float(e[0]=='confirmed' or app(e)>0),t+' +letters')
