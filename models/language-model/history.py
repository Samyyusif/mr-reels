# تجارب السيرش والذاكرة والترتيب والشات. الخطوات بالترتيب، من مجلد شغل فاضي:
#   python3 history.py corpus   ينزّل ويكيبيديا العربية (wikimedia/wikipedia، 20231101.ar) ويفردها في wiki/all.txt
#   gcc -O3 index.c -o index && ./index          يبني الفهرس
#   روابط ويكيبيديا: arwiki-latest-{page,redirect,linktarget,pagelinks}.sql.gz من dumps.wikimedia.org (أول ديسمبر 2026) جوه dumps/
#   gcc -O3 pagerank.c -o pagerank && ./pagerank
#   python3 history.py search | memory | order | chat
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
    def score(s, q, rare): # عدد التكرار، أو التكرار × لوغاريتم الندرة. لازم الصفحة يبقى فيها كل الكلمات
        r, c = np.zeros(s.n, 'f4'), np.zeros(s.n, 'u1')
        for w in norm(q): d, t = s.post(w); r[d] += t * (np.log(s.n / len(d)) if rare else 1); c[d] += 1
        r[c < len(norm(q))] = 0; return r

def search():
    x = Index(); q = 'من اكتشف القهوة'; top = lambda r, k=4: [(x.title[i], round(float(r[i]))) for i in np.argsort(-r)[:k]]; raw = open('wiki/all.txt', 'rb').read(); t = time.perf_counter(); p = c = 0; w = 'القهوة'.encode()
    while (p := raw.find(w, p)) >= 0: p += 1; c += 1
    print('قراية الكل', round(time.perf_counter() - t, 2), 'ثانية'); t = time.perf_counter(); d, f = x.post('القهوة'); f.argmax(); print('من الفهرس', round((time.perf_counter() - t) * 1000, 3), 'ملّي ثانية،', len(d), 'صفحة'); print('الندرة', {w: round(float(np.log(x.n / len(x.post(w)[0]))), 2) for w in norm(q)})
    a, b = x.score(q, False), x.score(q, True); print('فيها التلاتة:', int((a > 0).sum())); print('بالعدد', top(a)); print('بالوزن', top(b))
    g = np.fromfile('wiki/pr.bin', dtype=[('id', 'u4'), ('links', 'u4'), ('pr', 'f4')]); g = {int(r['id']): (int(r['links']), float(r['pr'])) for r in g}; link, pr = (np.array([g.get(i, (0, .15))[j] for i in x.pid], 'f4') for j in (0, 1)); r = b * np.log1p(pr); print('بالوزن والروابط', [(n, v, int(link[x.title.index(n)])) for n, v in top(r)])
    ad = sum(k * np.log(x.n / len(x.post(w)[0])) for w, k in zip(norm(q), (1, 1, 100))); print('الإعلان', round(ad), '| ترتيبه بالوزن', int((b > ad).sum()) + 1, '| وبالروابط', int((r > ad * np.log1p(.15)).sum()) + 1); m, h = (set(x.post(w)[0].tolist()) for w in ('موبايل', 'هاتف')); print('موبايل', len(m), '| هاتف من غير موبايل', len(h - m))

def memory():
    exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'memory.py')).read(), {'__name__': 'm', 'sys': type('s', (), {'argv': ['', '540']})})

def order():
    import torch; from transformers import AutoModel, AutoTokenizer; torch.set_grad_enabled(False); B, M = AutoTokenizer.from_pretrained('aubmindlab/bert-base-arabertv02'), AutoModel.from_pretrained('aubmindlab/bert-base-arabertv02').eval(); W = M.embeddings.position_embeddings.weight; keep = W.clone()
    for on in (0, 1):
        W.copy_(keep if on else keep * 0); v = []
        for s in ('الكلب عض الرجل', 'الرجل عض الكلب'): e = B(s, return_tensors='pt'); v.append(M(**e).last_hidden_state[0][B.convert_ids_to_tokens(e.input_ids[0]).index('الكلب')].clone())
        print('بأرقام الأماكن' if on else 'من غيرها', 'أكبر فرق', float((v[0] - v[1]).abs().max()), [[round(float(z), 2) for z in q[:16]] for q in v])

def chat():
    import torch; from transformers import AutoModelForCausalLM, AutoTokenizer; torch.set_grad_enabled(False); load = lambda n: (AutoTokenizer.from_pretrained(n), AutoModelForCausalLM.from_pretrained(n, dtype=torch.bfloat16).eval()); G = dict(do_sample=False, temperature=None, top_p=None, top_k=None); digits = lambda s: (re.findall(r'-?\d+', s.replace(',', '')) or ['x'])[-1]
    T, M = load('Qwen/Qwen2.5-1.5B'); e = T('من اكتشف القهوة؟', return_tensors='pt'); print('خام:', T.decode(M.generate(**e, max_new_tokens=70, **G)[0][e.input_ids.shape[1]:])); T, M = load('Qwen/Qwen2.5-1.5B-Instruct'); T.padding_side = 'left'
    def ask(l, n, **k):
        o = []
        for i in range(0, len(l), 20): e = T([T.apply_chat_template([{'role': 'user', 'content': q}], tokenize=False, add_generation_prompt=True, **k) for q in l[i:i + 20]], return_tensors='pt', padding=True); o += [T.decode(z[e.input_ids.shape[1]:], skip_special_tokens=True).strip() for z in M.generate(**e, max_new_tokens=n, **G)]
        return o
    print('متعلم من أمثلة:', ask(['مين اكتشف القهوة؟'], 120)[0]); x = Index(); raw = open('wiki/all.txt', 'rb').read().split(b'\x01')[x.title.index('قهوة')].decode(); page = '\n'.join([p for p in raw.split('\n') if len(p) > 80][:2])
    for q in ('مين اكتشف القهوة؟', 'من اكتشف القهوة ومتى؟'): print('والصفحة قدامه:', ask([f'اقرأ الصفحة دي وجاوب منها بس في جملة واحدة.\n\nالصفحة:\n{page}\n\nالسؤال: {q}'], 80)[0])
    random.seed(1); P = []
    for _ in range(40):
        a, b, c, d, pay = random.randint(12, 45), random.randint(3, 9), random.randint(2, 6), random.randint(8, 30), random.choice([200, 300, 400, 500, 600]); pay = pay if pay >= a * b + c * d else 1000; P.append((f'كوب القهوة ثمنه {a} جنيها وقطعة الكيك ثمنها {d} جنيها. اشتريت {b} أكواب قهوة و{c} قطع كيك ودفعت {pay} جنيها. كم الباقي؟', pay - a * b - c * d))
    for name, end, n in (('على طول', '\nاكتب الناتج النهائي فقط كرقم واحد بدون أي شرح.', 12), ('بالخطوات', '\nفكر خطوة خطوة، ثم اكتب في السطر الأخير: الناتج = الرقم', 260)): print(name, sum(digits(o) == str(r) for o, (_, r) in zip(ask([q + end for q, _ in P], n), P)), 'من 40')
    random.seed(3); P = [(random.randint(1000, 9999), random.randint(1000, 9999)) for _ in range(50)]; print('ضرب بدماغه', sum(digits(o) == str(a * b) for o, (a, b) in zip(ask([f'كم حاصل ضرب {a} × {b}؟ اكتب الرقم النهائي فقط.' for a, b in P], 14), P)), 'من 50'); ok = 0
    tool = [{'type': 'function', 'function': {'name': 'calculator', 'description': 'يحسب ناتج عملية حسابية', 'parameters': {'type': 'object', 'properties': {'expression': {'type': 'string', 'description': 'العملية مثل 12*34'}}, 'required': ['expression']}}}]
    for o, (a, b) in zip(ask([f'كم حاصل ضرب {a} × {b}؟' for a, b in P], 50, tools=tool), P): # البرنامج بيقرا الطلب وينفّذ الضرب
        m = re.search(r'"expression":\s*"\s*(\d+)\s*[*×]\s*(\d+)\s*"', o); ok += bool(m) and int(m[1]) * int(m[2]) == a * b
    print('وبالآلة', ok, 'من 50')

if __name__ == '__main__': globals()[sys.argv[1]]()
