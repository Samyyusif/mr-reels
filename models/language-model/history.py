# تجارب السيرش والـRNN والشات. الخطوات بالترتيب، من مجلد شغل فاضي:
#   python3 history.py corpus   ينزّل ويكيبيديا العربية (wikimedia/wikipedia، 20231101.ar) ويفردها في wiki/all.txt
#   gcc -O3 index.c -o index && ./index          يبني الفهرس
#   روابط ويكيبيديا: arwiki-latest-{page,redirect,linktarget,pagelinks}.sql.gz من dumps.wikimedia.org (أول ديسمبر 2026) جوه dumps/
#   gcc -O3 pagerank.c -o pagerank && ./pagerank
#   python3 history.py search | memory | chat
import sys, os, re, time, json, random, struct, numpy as np
norm = lambda q: [re.sub('[أإآ]', 'ا', re.sub('[\u064b-\u065f\u0640]', '', w)) for w in re.findall('[\u0621-\u064a]+', q)]

def corpus():
    import pyarrow.parquet as pq; from huggingface_hub import hf_hub_download; os.makedirs('wiki', exist_ok=True); f, t, n = open('wiki/all.txt', 'wb'), open('wiki/titles.txt', 'w'), 0
    for i in range(7):
        for b in pq.ParquetFile(hf_hub_download('wikimedia/wikipedia', f'20231101.ar/train-0000{i}-of-00007.parquet', repo_type='dataset')).iter_batches(4096, columns=['id', 'title', 'text']):
            d = b.to_pydict()
            for k, ti, x in zip(d['id'], d['title'], d['text']): f.write(x.replace('\x01', ' ').encode() + b'\x01'); t.write(k + '\t' + ti.replace('\n', ' ') + '\n'); n += 1
    print(n, 'صفحة')

class Index:
    def __init__(s):
        r = [l.rstrip('\n').split('\t', 1) for l in open('wiki/titles.txt')]; s.pid, s.title = [int(a) for a, _ in r], [b for _, b in r]; s.n = len(r); s.p = np.memmap('wiki/post.bin', 'u4', 'r'); s.v = {}; b, i = open('wiki/vocab.bin', 'rb').read(), 0
        while i < len(b): k = b[i]; s.v[b[i + 1:i + 1 + k]] = struct.unpack_from('<QI', b, i + 1 + k); i += 13 + k
    def post(s, w): o, m = s.v.get(w.encode(), (0, 0)); a = np.asarray(s.p[o:o + m]).reshape(-1, 2); return a[:, 0], a[:, 1].astype('f4')

def search():
    x = Index(); d, t = x.post('القهوة'); n = np.zeros(x.n, 'f4'); n[d] = t; top = lambda r, k=4: [i for i in np.argsort(-r)[:k]]; print('"القهوة" في', len(d), 'صفحة من', x.n); print('بعدد مرات الكلمة', [(x.title[i], int(n[i])) for i in top(n)])
    g = np.fromfile('wiki/pr.bin', dtype=[('id', 'u4'), ('links', 'u4'), ('pr', 'f4')]); g = {int(r['id']): (int(r['links']), float(r['pr'])) for r in g}; link, pr = (np.array([g.get(i, (0, .15))[j] for i in x.pid], 'f4') for j in (0, 1)); r = n * np.log1p(pr); print('ومع اللينكات', [(x.title[i], int(link[i])) for i in top(r)])
    print('صفحة غش فيها الكلمة 200 مرة ومن غير لينكات: ترتيبها بالعدد', int((n > 200).sum()) + 1, 'ومع اللينكات', int((r > 200 * np.log1p(.15)).sum()) + 1)

def memory():
    exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'memory.py')).read(), {'__name__': 'm', 'sys': type('s', (), {'argv': ['', '540']})})

def chat():
    import torch; from transformers import AutoModelForCausalLM, AutoTokenizer; torch.set_grad_enabled(False); load = lambda n: (AutoTokenizer.from_pretrained(n), AutoModelForCausalLM.from_pretrained(n, dtype=torch.bfloat16).eval()); G = dict(do_sample=False, temperature=None, top_p=None, top_k=None)
    T, M = load('Qwen/Qwen2.5-1.5B'); e = T('من اكتشف القهوة؟', return_tensors='pt'); print('خام:', T.decode(M.generate(**e, max_new_tokens=70, **G)[0][e.input_ids.shape[1]:])); T, M = load('Qwen/Qwen2.5-1.5B-Instruct'); T.padding_side = 'left'
    def ask(l, n, **k):
        o = []
        for i in range(0, len(l), 20): e = T([T.apply_chat_template([{'role': 'user', 'content': q}], tokenize=False, add_generation_prompt=True, **k) for q in l[i:i + 20]], return_tensors='pt', padding=True); o += [T.decode(z[e.input_ids.shape[1]:], skip_special_tokens=True).strip() for z in M.generate(**e, max_new_tokens=n, **G)]
        return o
    print('متعلم من أمثلة:', ask(['مين اكتشف القهوة؟'], 120)[0]); x = Index(); raw = open('wiki/all.txt', 'rb').read().split(b'\x01')[x.title.index('قهوة')].decode(); page = '\n'.join([p for p in raw.split('\n') if len(p) > 80][:2])
    for q in ('مين اكتشف القهوة؟',): print('والصفحة قدامه:', ask([f'اقرأ الصفحة دي وجاوب منها بس في جملة واحدة.\n\nالصفحة:\n{page}\n\nالسؤال: {q}'], 80)[0])

if __name__ == '__main__': globals()[sys.argv[1]]()
