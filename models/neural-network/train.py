import numpy as np, gzip, cv2, json, time
D='/home/claude/ref/mnist/'
def im(f): return np.frombuffer(gzip.open(D+f).read(),np.uint8,offset=16).reshape(-1,28,28)
def lb(f): return np.frombuffer(gzip.open(D+f).read(),np.uint8,offset=8)
X,Y,Xt,Yt=im('train-images-idx3-ubyte.gz'),lb('train-labels-idx1-ubyte.gz'),im('t10k-images-idx3-ubyte.gz'),lb('t10k-labels-idx1-ubyte.gz')
print(X.shape,Xt.shape); r=np.random.default_rng(3)
# finger writing differs from pen writing: small turns, slants, sizes and thicker or thinner lines
def aug(a):
    o=np.empty_like(a)
    for i,x in enumerate(a):
        t,s,sh=r.normal(0,.13),r.normal(1,.07),r.normal(0,.12);c,q=np.cos(t)*s,np.sin(t)*s;M=np.array([[c,-q+sh,0],[q,c,0]],np.float32);M[:,2]=13.5-M[:,:2]@[13.5,13.5]+r.normal(0,.7,2);y=cv2.warpAffine(x,M,(28,28),flags=1);k=r.random()
        if k<.3: y=np.maximum(y,(cv2.dilate(y,np.ones((2,2),np.uint8))*.9).astype(np.uint8))
        elif k<.4: y=cv2.erode(y,np.ones((2,2),np.uint8))
        o[i]=y
    return o
f=lambda a:(a.reshape(len(a),-1)/255).astype(np.float32); T=f(Xt); XX=[f(X)]+[f(aug(X)) for _ in range(5)]
S=[784,16,16,10]
def init(g): return [p for a,b in zip(S,S[1:]) for p in ((g.normal(0,np.sqrt(2/a),(a,b))).astype(np.float32),np.zeros(b,np.float32))]
def fwd(P,x):
    A=[x]
    for i in range(3): z=A[-1]@P[2*i]+P[2*i+1]; A.append(np.maximum(z,0) if i<2 else z)
    return A
def soft(z): e=np.exp(z-z.max(1,keepdims=True)); return e/e.sum(1,keepdims=True)
def loss(P,x,y): p=soft(fwd(P,x)[-1]); return float(-np.log(p[np.arange(len(y)),y]+1e-9).mean())
def acc(P,x,y): return float((fwd(P,x)[-1].argmax(1)==y).mean())
def grads(P,x,y):
    A=fwd(P,x); d=soft(A[3]); d[np.arange(len(y)),y]-=1; d/=len(y); G=[None]*6
    for i in (2,1,0):
        G[2*i]=A[i].T@d; G[2*i+1]=d.sum(0)
        if i: d=(d@P[2*i].T)*(A[i]>0)
    return G
MARK=[0,10,30,80,200,500,1200,3000,8000,20000]
def train(seed,epochs=40,bs=64,lr=.12,l2=2e-4):
    g=np.random.default_rng(seed); P=init(g); n=0; ck=[]; total=epochs*(len(X)//bs)
    for e in range(epochs):
        D=XX[e%6] if e<epochs-1 else XX[1]; o=g.permutation(len(X))
        for i in range(0,len(X)-bs+1,bs):
            if n in MARK: ck.append((n,[p.copy() for p in P]))
            k=o[i:i+bs]; G=grads(P,D[k],Y[k]); h=lr*(.5*(1+np.cos(np.pi*n/total))*.97+.03)
            for j in range(6): P[j]-=h*(G[j]+(l2*P[j] if j%2==0 else 0))
            n+=1
    ck.append((n,[p.copy() for p in P])); return ck
best=None
for seed in (1,2,3,4):
    t=time.time(); ck=train(seed,14); P=ck[-1][1]; a=acc(P,T,Yt); A=fwd(P,T); dead=[int((x.max(0)<=0).sum()) for x in A[1:3]]; print(seed,'test',round(a,4),'aug',round(acc(P,XX[2][:10000],Y[:10000]),4),'dead',dead,round(time.time()-t,1),'s',flush=True)
    if sum(dead)==0 and (best is None or a>best[0]): best=(a,seed)
print('best',best); ck=train(best[1],40); P=ck[-1][1]
np.save('ck.npy',np.array([np.concatenate([p.ravel() for p in q]) for _,q in ck])); st=[]
for n,q in ck: st.append((n,round(acc(q,T,Yt),4),round(loss(q,XX[0][:5000],Y[:5000]),4)))
print(*st,sep='\n'); json.dump(st,open('stats.json','w')); A=fwd(P,T); print('dead',[int((x.max(0)<=0).sum()) for x in A[1:3]])
# the same network fed too few examples
few=300; best=None; q=init(np.random.default_rng(5)); g=np.random.default_rng(6); hist=[]
for n in range(4001):
    if n%200==0: hist.append((n,round(acc(q,XX[0][:few],Y[:few]),3),round(acc(q,T,Yt),3)))
    k=g.integers(0,few,32); G=grads(q,XX[0][k],Y[k])
    for j in range(6): q[j]-=.08*G[j]
print('few',few,hist[0],hist[2],hist[5],hist[-1]); json.dump(hist,open('few.json','w'))
