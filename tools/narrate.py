"""Makes the narration files offline, on this computer. No text leaves the machine.
Usage: python3 tools/narrate.py <models folder> [voice]
Models: Murya Hausa (adab-tech/murya-piper-hausa-tts, CC BY-NC-SA 4.0) as ha.onnx + ha.json;
        Piper en_GB Alan (sherpa-onnx package vits-piper-en_GB-alan-medium)."""
import json, re, sys, os, numpy as np, lameenc
M = sys.argv[1]; only = sys.argv[2:] ; here = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
story = json.load(open(f'{here}/src/content/story.json', encoding='utf8'))
ONES = ['','ɗaya','biyu','uku','huɗu','biyar','shida','bakwai','takwas','tara']
TENS = {2:'ashirin',3:'talatin',4:"arba'in",5:'hamsin',6:'sittin',7:"saba'in",8:'tamanin',9:"casa'in"}
def ha_num(n):
    p=[]
    if n>=1000: p.append('dubu '+ha_num(n//1000)); n%=1000
    if n>=100: p.append('ɗari '+ONES[n//100]); n%=100
    if n>=20: p.append(TENS[n//10]); n%=10
    elif n>=10: p.append('goma'+(' sha '+ONES[n%10] if n%10 else '')); n=0
    if n: p.append(ONES[n])
    return ' da '.join(p)
def sentences(t): return [s.strip() for s in re.split(r'(?<=[.!?:])\s+', t) if s.strip()]
def trim(a, sr, thr=.006):
    i=np.where(abs(a)>thr)[0]
    return a[max(0,i[0]-int(.03*sr)):i[-1]+int(.08*sr)] if len(i) else a
def ha_engine(sid):
    import onnxruntime as ort
    s=ort.InferenceSession(f'{M}/ha.onnx'); ids=json.load(open(f'{M}/ha.json',encoding='utf8'))['phoneme_id_map']
    def say(t):
        t=re.sub(r'\d+',lambda m:ha_num(int(m[0])),t.lower().replace('’',"'").replace('ā','a')); x=[1]
        for c in t:
            if c in ids: x+=ids[c]+[0]
        x+=[2]
        a=s.run(None,{'input':np.array([x],'int64'),'input_lengths':np.array([len(x)],'int64'),'scales':np.array([.6,1.08,.75],'float32'),'sid':np.array([sid],'int64')})[0].squeeze()
        return trim(a,22050)
    return say,22050
def en_engine():
    from piper import PiperVoice, SynthesisConfig   # brings its own pronunciation data
    d=f'{M}/vits-piper-en_GB-alan-medium'
    v=PiperVoice.load(f'{d}/en_GB-alan-medium.onnx'); c=SynthesisConfig(length_scale=1.08)
    # Spelling hints so the English voice says the names closer to how the family does.
    SAY=[('Ƙusa','Koossa'),('Bugaje','Boogajay'),('Giɗe','Gidday'),('Giɗaɗo','Gidado'),('Magajin','Magajin'),('Torodɓe','Torodbay')]
    def say(x):
        for p,q in SAY: x=x.replace(p,q)
        x=x.translate(str.maketrans('ɗƊƙƘɓƁ','dDkKbB'))
        a=np.concatenate([z.audio_float_array for z in v.synthesize(x,c)]).astype('float32')
        assert abs(a).max()>.05, 'silent: '+x
        return trim(a,v.config.sample_rate)
    return say,22050
V={'garba':('ha',lambda:ha_engine(6)),'asabe':('ha',lambda:ha_engine(5)),'alan':('en',en_engine)}
for v,(lang,mk) in V.items():
    if only and v not in only: continue
    say,sr=mk(); out=f'{here}/public/narration/{v}'; os.makedirs(out,exist_ok=True); marks={}
    for ch in story:
        parts=[];t=0;mk_=[]
        def add(a,gap):
            global_t=None
            parts.append(a); parts.append(np.zeros(int(gap*sr),'float32'))
        a=say(ch[lang]+'.'); mk_.append([-1,0,0]); add(a,.75); t=len(a)/sr+.75
        for i,p in enumerate(ch['p']):
            for j,s in enumerate(sentences(p[lang])):
                a=say(s); mk_.append([i,j,round(t,2)]); g=.34; add(a,g); t+=len(a)/sr+g
            add(np.zeros(1,'float32'),.4); t+=.4+1/sr
        x=np.concatenate(parts); x=x/max(abs(x).max(),1e-6)*.89
        e=lameenc.Encoder(); e.set_bit_rate(56); e.set_in_sample_rate(sr); e.set_channels(1); e.set_quality(2); e.silence() if hasattr(e,'silence') else None
        b=e.encode((x*32767).astype('int16').tobytes())+e.flush(); open(f'{out}/{ch["id"]}.mp3','wb').write(b)
        marks[ch['id']]={'d':round(len(x)/sr,2),'m':mk_}; print(v,ch['id'],marks[ch['id']]['d'],flush=True)
    json.dump(marks,open(f'{out}/marks.json','w'))
