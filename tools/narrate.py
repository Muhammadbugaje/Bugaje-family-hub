"""Makes the narration files offline, on this computer. No text leaves the machine.
Usage: python3 tools/narrate.py <models folder> [voice ...] [--only chapter,chapter]
Hausa:   Murya (adab-tech/murya-piper-hausa-tts, CC BY-NC-SA 4.0) as ha.onnx + ha.json. Eight speakers.
English: Kokoro 82M (Apache 2.0, k2-fsa package kokoro-multi-lang-v1_0) in kok/, and Piper voices trained on public domain
         LibriVox readings (cori, norman, john, kristin) with bryce (public domain) and northern_english_male (CC BY-SA 4.0) in pv/.
Hausa names are never left to an English voice's guess: every one is spelled out in sounds first (see `name`)."""
import json, re, sys, os, glob, warnings, numpy as np, lameenc
warnings.filterwarnings('ignore'); a = sys.argv[1:]; M = a[0]; pick = a[a.index('--only')+1].split(',') if '--only' in a else None
only = [x for x in a[1:] if not x.startswith('--') and x != ','.join(pick or [])]; here = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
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

# ---- Hausa names in sounds. Hausa is written as it is spoken, so the spelling gives the sounds; the weight falls on the last syllable but one. ----
PLAIN = str.maketrans('ɗƊƙƘɓƁ’','dDkKbB\'')
CONS = [('sh','ʃ'),('ts','ts'),('gh','ɡ'),('dh','d'),('th','θ'),('c','tʃ'),('j','dʒ'),('y','j'),('g','ɡ'),('r','ɹ'),("'",'')]
SAID = {"qur'an":'kʊɹˈɑːn','muhammad':'mʊhˈæməd','muhammadu':'mʊhˈæmədˌuː','allah':'ɐlˈɑː','islam':'ɪzlˈɑːm','fulani':'fuːlˈɑːni','hausa':'hˈaʊsɐ','hausaland':'hˈaʊsɐlˌænd','hajj':'hˈædʒ','fiqh':'fˈɪk','sunna':'sˈʊnɐ','ramadan':'ɹˈæmədˌɑːn',
  'sokoto':'sˈoʊkətˌoʊ','katsina':'kˈætsɪnˌɑː','kano':'kˈɑːnoʊ','zaria':'zˈɑːɹiˌɑː','kaduna':'kɐdˈuːnɐ','jigawa':'dʒɪɡˈɑːwɐ','senegal':'sˈɛnɪɡˌɔːl','niger':'nˈaɪdʒə','timbuktu':'tˌɪmbʌktˈuː','tripoli':'tɹˈɪpəli','tuareg':'twˈɑːɹɛɡ','barth':'bˈɑːɹt','ghadames':'ɡɐdˈɑːmɛs',
  'maghili':'mæɡˈiːli','uthman':'ʊθmˈɑːn','umar':'ˈuːmɑː','ibn':'ˈɪbən','al':'æl','jajis':'dʒˈɑːdʒiz','mujaddid':'mʊdʒˈædɪd','hijra':'hˈɪdʒɹɐ','adhan':'ɐðˈɑːn','ihya':'ˈɪxjɑː','us':'ʊs','bayan':'bɐjˈɑːn','wujub':'wʊdʒˈuːb','asma\'u':'ɐsmˈɑːʔuː','ma':'mɑː','na':'nɑː','ta':'tɑː','ara':'ˈɑːɹɑː','alhaji':'ælhˈɑːdʒi','hajiya':'hædʒˈiːjɐ','sultan':'sˈʌltən','emir':'ɛmˈɪə','berber':'bˈɜːbə','wolof':'wˈoʊlɒf','bornu':'bˈɔːnuː','gonja':'ɡˈɒndʒɐ','heinrich':'hˈaɪnɹɪk','abubakar':'ɐbuːbˈɑːkɐ','usman':'ʊsmˈɑːn','agadez':'ˈæɡɐdˌɛz','malam':'mˈɑːlɐm','sallah':'sˈælɐ','tamasheq':'tˈæmɐʃˌɛk'}
def name(w, gb=True):
    k=w.translate(PLAIN).lower(); tail=''
    for e in ("'s","s'"):
        if k.endswith(e) and k not in SAID: k,tail=k[:-2]+('s' if e=="s'" else ''),('z' if e=="'s" else '')
    if k in SAID: r=SAID[k]+tail; return r if not gb else r.replace('oʊ','əʊ')
    s=k
    parts=re.findall(r"(ai|au|aa|[aeiou])|([^aeiou]+)",s); v=[i for i,(x,_) in enumerate(parts) if x]; hit=v[-2] if len(v)>1 else (v[0] if v else -1); out=''
    for i,(x,c) in enumerate(parts):
        if c:
            for p,q in CONS: c=c.replace(p,q) if p!='y' or True else c
            out+=c
        else:
            last=i==v[-1]; st='ˈ' if i==hit else ''
            out+=st+({'a':'ɑː','aa':'ɑː','e':'eɪ','i':'iː','o':'oʊ','u':'uː','ai':'aɪ','au':'aʊ'}[x] if st else {'a':'ɑː' if last else 'ɐ','aa':'ɑː','e':'eɪ','i':'i','o':'oʊ','u':'uː' if last else 'ʊ','ai':'aɪ','au':'aʊ'}[x])
    out=re.sub(r'([bdfɡklmnpstz])\1',r'\1',out); out=re.sub(r'eɪ(?=[bdfɡklmnstʃ]($|[bdfɡklmnstʃ]))','ɛ',out) if not s.endswith('e') or 'eɪ' in out[:-2] and False else out
    if re.search(r'e(bb|ll|nn|ss|kk|l$|n$)',s): out=re.sub(r'eɪ(?=[blnskɡ])(?!.*eɪ)','ɛ',out)
    out+=tail; return out.replace('oʊ','əʊ') if gb else out
ENGLISH = set('a an and the he she it they we his her their our its in on at of to for from by with but yet so as if when then after before once twice some many most more one two three four five six seven eight nine ten people men women life town traders scholars governments scroll add ours perhaps afterwards whenever think close writers history histories book gate gates lake hill river north south east west'.split())
def names_of():
    """Words of the story that an English dictionary does not hold."""
    lex={l.split(' ',1)[0] for l in open(f'{M}/lexicon-gb-en.txt',encoding='utf8')}; t=' '.join(p['en'] for c in story for p in c['p'])+' '+' '.join(c['en'] for c in story); out=set(SAID)
    for w in set(re.findall(r"[A-Za-zɗƊƙƘɓƁ’']+",t)):
        k=w.translate(PLAIN).lower().strip("'"); b=re.sub(r"'s$",'',k)
        if b in SAID or re.search('[ɗƊƙƘɓƁ]',w): out.add(k); continue
        if w[0].isupper() and b not in lex and b not in ENGLISH: out.add(k)
    return out|{'malam','baba','bello','sambo','ali','aliyu','dodo','nana','mani','abe','lado','bala','lali','mande','dallaje','wali','jafi','sharo','kalankuwa','magaji','wakili','allo'}
LEAVE = {"histories","muslim's","us","german","arab","emirs"}
def years(t):
    W='zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(); T='x x twenty thirty forty fifty sixty seventy eighty ninety'.split()
    two=lambda n: W[n] if n<20 else T[n//10]+(' '+W[n%10] if n%10 else '')
    def f(m):
        n=int(m[0])
        if 1100<=n<2000: return two(n//100)+' '+('hundred' if n%100==0 else 'oh '+W[n%100] if n%100<10 else two(n%100))
        if 2000<=n<2010: return 'two thousand'+(' and '+W[n%10] if n%10 else '')
        if 2010<=n<2100: return 'twenty '+two(n%100)
        return m[0]
    return re.sub(r'\b\d{4}\b',f,t)
NAMES=None
def spell(t, gb):
    global NAMES
    if NAMES is None: NAMES=names_of()-LEAVE
    t=years(t).replace('’',"'").replace('-',' ')
    def f(m):
        k=m[0].translate(PLAIN).lower(); core=k.strip("'") if k not in SAID else k; base=re.sub(r"'s$",'',core)
        if k=='us': return m[0]
        return f'[[{name(core,gb)}]]' if (core in NAMES or base in NAMES) and k not in LEAVE else m[0]
    t=t.replace('Ihya us Sunna','[[ˈɪxjɑː ʊs sˈʊnɐ]]')
    return ''.join(x if x.startswith('[[') else re.sub(r"[A-Za-zɗƊƙƘɓƁ']+",f,x) for x in re.split(r'(\[\[.*?\]\])',t))

# ---- The voices ----
def ha_engine(sid, pace=1.08):
    import onnxruntime as ort
    o=ort.SessionOptions(); o.intra_op_num_threads=2; s=ort.InferenceSession(f'{M}/ha.onnx',o); ids=json.load(open(f'{M}/ha.json',encoding='utf8'))['phoneme_id_map']
    def say(t):
        t=re.sub(r'\d+',lambda m:ha_num(int(m[0])),t.lower().replace('’',"'").replace('ā','a')); x=[1]
        for c in t:
            if c in ids: x+=ids[c]+[0]
        x+=[2]
        a=s.run(None,{'input':np.array([x],'int64'),'input_lengths':np.array([len(x)],'int64'),'scales':np.array([.6,pace,.75],'float32'),'sid':np.array([sid],'int64')})[0].squeeze()
        return trim(a,22050)
    return say,22050
def piper_engine(f, gb, pace=1.1, n=.55, w=.6):
    from piper_tts import PiperVoice, SynthesisConfig   # brings its own pronunciation data
    v=PiperVoice.load(f); c=SynthesisConfig(length_scale=pace,noise_scale=n,noise_w_scale=w)
    def say(x):
        a=np.concatenate([z.audio_float_array for z in v.synthesize(spell(x,gb),c)]).astype('float32'); assert abs(a).max()>.05, 'silent: '+x
        return trim(a,v.config.sample_rate)
    return say,v.config.sample_rate
def kokoro_engine(sid, gb, pace=.92):
    import onnxruntime as ort
    from piper_tts.phonemize_espeak import EspeakPhonemizer
    d=f'{M}/kok'; o=ort.SessionOptions(); o.intra_op_num_threads=3; s=ort.InferenceSession(f'{d}/model.onnx',o); st=np.fromfile(f'{d}/voices.bin','float32').reshape(-1,510,1,256)[sid]; E=EspeakPhonemizer()
    tok={}
    for l in open(f'{d}/tokens.txt',encoding='utf8'):
        k,i=l.rstrip('\n').rsplit(' ',1); tok[k or ' ']=int(i)
    TO=[('a\u0361ɪ','I'),('aɪ','I'),('aʊ','W'),('dʒ','ʤ'),('eɪ','A'),('tʃ','ʧ'),('ɔɪ','Y'),('əʊ','Q'),('oʊ','O' if not gb else 'Q'),('eə','ɛː'),('ɚ','əɹ'),('r','ɹ'),('x','h'),('ɐ','ə'),('\u0303',''),('\u0329',''),('ʲ','')]
    def ipa(t):
        out=''
        for x in re.split(r'(\[\[.*?\]\])',t):
            if x.startswith('[['): out+=x[2:-2]
            elif x: 
                p=' '.join(''.join(q) for q in E.phonemize('en-gb-x-rp' if gb else 'en-us',x)) if re.search('[A-Za-z]',x) else x
                out+=(' ' if x[0]==' ' and not p.startswith(' ') else '')+p.strip()+(' ' if x[-1]==' ' else '')
        for p,q in TO: out=out.replace(p,q)
        if not gb: out=out.replace('ɜːɹ','ɜɹ').replace('ɜː','ɜɹ').replace('ː','')
        out=re.sub(r'(?<![AIOQWYa-zɑɒæɛɪʊʌɔəɜ])e(?!ː)','ɛ',out)
        return re.sub(r'\s+',' ',out).strip()
    inp=[i.name for i in s.get_inputs()]
    def say(x):
        p=ipa(spell(x,gb)); ids=[tok[c] for c in p if c in tok][:508]; a=s.run(None,{inp[0]:np.array([[0,*ids,0]],'int64'),inp[1]:st[min(len(ids),509)],inp[2]:np.array([pace],'float32')})[0].squeeze(); assert abs(a).max()>.05,'silent: '+x
        return trim(a,24000,.004)
    say.ipa=ipa; return say,24000
pv=lambda f: f'{M}/pv/{f}.onnx'
V={'garba':('ha',lambda:ha_engine(6)),'sani':('ha',lambda:ha_engine(2)),'audu':('ha',lambda:ha_engine(1)),'tanko':('ha',lambda:ha_engine(4)),'asabe':('ha',lambda:ha_engine(5)),'ladi':('ha',lambda:ha_engine(0)),'talatu':('ha',lambda:ha_engine(7)),'jummai':('ha',lambda:ha_engine(3)),
   'george':('en',lambda:kokoro_engine(26,True)),'emma':('en',lambda:kokoro_engine(21,True)),'michael':('en',lambda:kokoro_engine(16,False)),'bella':('en',lambda:kokoro_engine(2,False)),
   'cora':('en',lambda:piper_engine(pv('en_GB-cori-high'),True)),'norman':('en',lambda:piper_engine(pv('en_US-norman-medium'),False)),'john':('en',lambda:piper_engine(pv('en_US-john-medium'),False)),'kristin':('en',lambda:piper_engine(pv('en_US-kristin-medium'),False)),'bryce':('en',lambda:piper_engine(pv('en_US-bryce-medium'),False)),'rowan':('en',lambda:piper_engine(pv('en_GB-northern_english_male-medium'),True,1.08,.5,.333)),
   'alan':('en',lambda:piper_engine(f'{M}/vits-piper-en_GB-alan-medium/en_GB-alan-medium.onnx',True))}
def level(x):
    """The same loudness for every voice, with the peaks rounded off instead of cut."""
    loud=x[abs(x)>.01]; r=np.sqrt((loud**2).mean()) if len(loud) else 1; y=x*(.105/max(r,1e-5)); return np.tanh(y*1.15)/1.15
def make(v, chapters=None):
    lang,mk=V[v]; say,sr=mk(); out=f'{here}/public/narration/{v}'; os.makedirs(out,exist_ok=True); f=f'{out}/marks.json'; marks=json.load(open(f)) if os.path.exists(f) else {}
    for ch in story:
        if chapters and ch['id'] not in chapters: continue
        parts=[]; t=0; m=[]
        def add(a,gap):
            parts.append(a); parts.append(np.zeros(int(gap*sr),'float32')); return (len(a)+int(gap*sr))/sr
        m.append([-1,0,0]); t+=add(np.zeros(int(.25*sr),'float32'),0); t+=add(say(ch[lang]+'.'),1.0)
        for i,p in enumerate(ch['p']):
            ss=sentences(p[lang])
            for j,s in enumerate(ss):
                # A storyteller waits longer after a short line, and longest at the end of a thought.
                m.append([i,j,round(t,2)]); t+=add(say(s), .95 if j==len(ss)-1 else .5 if len(s)<42 else .38)
        x=level(np.concatenate(parts)); e=lameenc.Encoder(); e.set_bit_rate(32); e.set_in_sample_rate(sr); e.set_channels(1); e.set_quality(2); e.silence() if hasattr(e,'silence') else None
        open(f'{out}/{ch["id"]}.mp3','wb').write(bytes(e.encode((x*32767).astype('int16').tobytes())+e.flush())); marks[ch['id']]={'d':round(len(x)/sr,2),'m':m}; json.dump(marks,open(f,'w')); print(v,ch['id'],marks[ch['id']]['d'],flush=True)
if __name__=='__main__':
    for v in only or V: make(v,pick)
