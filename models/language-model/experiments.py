# كل أرقام الدرس وأماكن الكلمات طالعة من هنا. python3 experiments.py data.json   (torch و transformers و scikit-learn، من غير كارت شاشة)
# النموذج: AraGPT2-medium، جامعة بيروت الأمريكية. 24 طبقة، قاموس 64000 حتة كلمة، كل واحدة 1024 رقم. https://huggingface.co/aubmindlab/aragpt2-medium
import sys, json, numpy as np, torch
from transformers import GPT2LMHeadModel, GPT2TokenizerFast
from sklearn.manifold import TSNE
torch.set_grad_enabled(False); NAME = 'aubmindlab/aragpt2-medium'
T = GPT2TokenizerFast.from_pretrained(NAME); M = GPT2LMHeadModel.from_pretrained(NAME, use_safetensors=True, attn_implementation='eager').eval(); W = M.transformer.wte.weight
ids = lambda s: T(' ' + s, return_tensors='pt').input_ids; word = lambda i: T.decode([int(i)]).strip(); unit = lambda a: a / a.norm(dim=-1, keepdim=True)
print('نفس الجدول في الدخول والخروج:', torch.equal(M.lm_head.weight, W), '| حجم القاموس', W.shape)

# 1) القاموس: رقم الكلمة مالوش علاقة بمعناها، ومكانها ليه
KINDS = dict(cups='كوب كأس فنجان زجاجة أكواب', drinks='الماء الشاي القهوة اللبن العصير الحليب', lands='كوبا فنزويلا المكسيك البرازيل بوليفيا كندا فرنسا روسيا مصر الصين', animals='كلب قط أسد حصان بقرة نمر', colors='أحمر أصفر أخضر أزرق أبيض أسود', body='يد عين رأس أذن أنف ذراع', cars='سيارة طائرة قطار دراجة حافلة', phones='موبايل هاتف جوال حاسوب')
words = [(w, int(ids(w)[0, 0]), k) for k, l in enumerate(KINDS.values()) for w in l.split()]; assert all(ids(w).shape[1] == 1 for w, _, _ in words)
names = [w for w, _, _ in words]; at = names.index; num = np.array([n for _, n, _ in words]); g = np.array([k for _, _, k in words]); X = W[num].numpy() - W.numpy().mean(0); X /= np.linalg.norm(X, axis=1, keepdims=True); S = X @ X.T; np.fill_diagonal(S, -1)
gap = abs(num[:, None] - num[None]); np.fill_diagonal(gap, 10**9); print(f'أقرب جار من نفس النوع: بالرقم {(g[gap.argmin(1)] == g).sum()} من {len(g)}، وبالمكان {(g[S.argmax(1)] == g).sum()} من {len(g)}')
print('الرف:', ' '.join(f'{names[i]}={num[i]}' for i in num.argsort())); E = unit(W); a, i = (E @ E[num[at('كوبا')]]).topk(9); print('أقرب كلمات لـ"كوبا" في القاموس كله:', [(word(x), round(float(v), 2)) for x, v in zip(i, a)][1:])

# 2) الخريطة: 1024 رقم مضغوطين لـ 3. بالعرض والطول t-SNE، والعمق اللي فضل بعدهم. وبعدها الكلمات بتتفرد شوية عشان تتقري
wide = np.array([.72 * len(w) + 2 for w in names]); D = np.sqrt(np.maximum(0, 2 - 2 * np.clip(X @ X.T, -1, 1))); near4 = (-S).argsort(1)[:, :3]
def spread(P, seed):
    r = np.random.default_rng(seed)
    for _ in range(1500):
        dx, dy = P[:, None, 0] - P[None, :, 0], P[:, None, 1] - P[None, :, 1]; ox, oy = (wide[:, None] + wide[None]) / 2 - abs(dx), 2.4 - abs(dy); hit = (ox > 0) & (oy > 0); np.fill_diagonal(hit, False)
        if not hit.any(): return P, True
        v = oy * 1.6 < ox; P[:, 1] += (hit * v * np.where(dy >= 0, 1, -1) * oy).sum(1) * .2 + r.normal(0, .01, len(P)); P[:, 0] += (hit * ~v * np.where(dx >= 0, 1, -1) * ox).sum(1) * .2; P[:, 0] = P[:, 0].clip(-21, 21); P[:, 1] = P[:, 1].clip(-12.5, 12.5)
    return P, False
def layout(seed):
    Y = TSNE(2, metric='precomputed', init='random', perplexity=6 + seed % 5, random_state=seed, learning_rate=50, max_iter=1000).fit_transform(D); Y -= Y.mean(0); Y = max((Y @ np.array([[np.cos(q), -np.sin(q)], [np.sin(q), np.cos(q)]]) for q in np.arange(0, np.pi, np.pi / 24)), key=lambda y: np.ptp(y[:, 0]) / np.ptp(y[:, 1]))
    Y = Y * [1 if Y[g == 2, 0].mean() < 0 else -1, 1 if Y[g < 2, 1].mean() > Y[g == 2, 1].mean() else -1]; Y = (Y - (Y.max(0) + Y.min(0)) / 2) / (np.ptp(Y, axis=0) / 2); A = np.c_[Y, np.ones(len(Y))]; R = X - A @ np.linalg.lstsq(A, X, rcond=None)[0]; z = np.linalg.svd(R - R.mean(0), full_matrices=False)[0][:, 0]
    P, ok = spread(np.c_[Y, z / abs(z).max()] * [20, 12.5, 6], seed); q = ((P[:, None] - P[None]) ** 2).sum(-1); np.fill_diagonal(q, 1e9); n = q.argsort(1); keep = (g[n[:, 0]] == g).mean(); same = np.mean([len(set(near4[i]) & set(n[i][:6])) / 3 for i in range(len(P))]); far = lambda b: np.linalg.norm(P[at('كوبا')] - P[at(b)])
    return keep + same + .012 * min(far('كوب'), 20) - .03 * far('فنزويلا') - .05 * np.linalg.norm(P[g == 0] - P[g == 0].mean(0), axis=1).max() - .02 * np.linalg.norm(P[g == 0].mean(0) - P[g == 1].mean(0)) - .02 * np.linalg.norm(P[g == 2] - P[g == 2].mean(0), axis=1).mean() - (not ok), keep, same, P
score, keep, same, P = max((layout(s) for s in range(150)), key=lambda q: q[0]); print(f'الخريطة المعروضة: {keep:.0%} من الكلمات أقرب جار ليها على الرسم من نفس نوعها، و{same:.0%} من أقرب 3 جيران الحقيقيين لسه حواليها')

# 3) السياق: "كوبا" ناحية الكوبايات (+) ولا البلاد (-)؟ بنحط مكانها كوب وفنجان وفرنسا في نفس الجملة ونقارن، طبقة طبقة
CUPS, LANDS = KINDS['cups'].split(), 'فرنسا فنزويلا المكسيك البرازيل روسيا إيران تركيا ألمانيا الأرجنتين بوليفيا فيتنام كندا الصين بولندا'.split()
def last(s, ban=()):
    t = ids(s); n = t.shape[1]; m = torch.full((n, n), float('-inf')).triu(1)
    for b in ban: m[n - 1, b] = float('-inf')
    return torch.stack([h[0, -1] for h in M(t, attention_mask=m[None, None], output_hidden_states=True).hidden_states])
def side(ctx, ban=()):
    k = last(ctx + ' كوبا', ban); c = torch.stack([last(ctx + ' ' + w, ban) for w in CUPS]); l = torch.stack([last(ctx + ' ' + w, ban) for w in LANDS]); mid = (c.mean(0) + l.mean(0)) / 2; s = [float(unit(k[i] - mid[i]) @ unit(c[:, i].mean(0) - mid[i])) for i in range(25)]
    a = torch.cat([c, l])[:, 24]; near = (unit(a - a.mean(0)) @ unit(k[24] - a.mean(0))).argmax(); return s, (CUPS + LANDS)[int(near)]
CUP_SAY = ['شرب الرجل', 'شرب الولد', 'شرب الطفل', 'شرب محمد', 'شرب الضيف', 'شرب أحمد', 'شربت المرأة', 'شربت البنت', 'شربت الأم', 'تناول الرجل', 'تناول الطفل', 'صب الرجل', 'صبت المرأة', 'كسر الولد', 'كسر الطفل', 'غسل الرجل', 'غسلت البنت', 'ملأ الرجل', 'ملأ الولد', 'طلب الضيف']
LAND_SAY = ['زار الرئيس', 'زار الوزير', 'زار الرجل', 'زار الوفد', 'زار السفير', 'زار البابا', 'زارت الوزيرة', 'غادر الرئيس', 'غادر الوزير', 'غادر الوفد', 'سافر الرئيس إلى', 'سافر الرجل إلى', 'وصل الرئيس إلى', 'عاد الوزير إلى', 'اتهمت أمريكا', 'هاجمت أمريكا', 'حاصرت أمريكا', 'يعيش الرجل في', 'ولد الرجل في', 'هزم المنتخب']
print('راحت الناحية الصح:', sum(side(c)[0][24] > 0 for c in CUP_SAY), 'من 20 جملة كوباية، و', sum(side(c)[0][24] < 0 for c in LAND_SAY), 'من 20 جملة بلد')
path = {}
for key, c in (('drink', 'شرب الرجل'), ('visit', 'زار الرئيس'), ('wrong', 'زار الرجل')):
    s, near = side(c); path[key] = [round(v, 3) for v in s]; t = ids(c); print(c, 'كوبا: الدخول', round(s[0], 2), 'الآخر', round(s[24], 2), '| أقرب كلمة:', near, '| لو غمّينا كلمة:', {word(t[0, b]): round(side(c, (b,))[0][24], 2) for b in range(t.shape[1])})

# 4) الرد: مكان آخر كلمة قصاد القاموس كله
guess = {}
for key, s in (('drink', 'شرب الرجل كوبا من'), ('wrong', 'زار الرجل كوبا من')):
    t = ids(s); p = M(t).logits[0, -1].softmax(-1); v, i = p.topk(6); guess[key] = {w: round(float(p[num[at(w)]]) * 100, 1) for w in KINDS['drinks'].split()}; print(s, [int(x) for x in t[0]], [(word(x), round(float(q) * 100, 1)) for x, q in zip(i, v)])
json.dump({'words': [[w, n, k, *[round(float(v), 1) for v in p]] for (w, n, k), p in zip(words, P)], 'path': path, 'guess': guess}, open(sys.argv[1], 'w'), ensure_ascii=False)
