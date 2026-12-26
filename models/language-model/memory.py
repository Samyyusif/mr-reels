# ذاكرة واحدة بتلف على الكلمات ضد البص المباشر: كلمات عشوائي وبعدها سؤال "الكلمة رقم كام كانت إيه؟"
import torch, torch.nn as nn, torch.nn.functional as F, time, sys
torch.manual_seed(0); torch.set_num_threads(1); V,L,H=40,24,192
CUR=[4]
class Seq(nn.Module):
    def __init__(s): super().__init__(); s.e=nn.Embedding(V,H); s.r=nn.LSTM(H,H,batch_first=True); s.q=nn.Embedding(L,H); s.o=nn.Sequential(nn.Linear(2*H,H),nn.ReLU(),nn.Linear(H,V))
    def forward(s,x,n,q): h,_=s.r(s.e(x)); return s.o(torch.cat([h[torch.arange(len(x)),n-1],s.q(q)],1))
class Look(nn.Module):
    def __init__(s): super().__init__(); s.e=nn.Embedding(V,H); s.p=nn.Embedding(L,H); s.q=nn.Embedding(L,H); s.k=nn.Linear(H,H); s.v=nn.Linear(H,H); s.o=nn.Sequential(nn.Linear(H,H),nn.ReLU(),nn.Linear(H,V))
    def forward(s,x,n,q): m=s.e(x)+s.p.weight[:x.shape[1]]; a=(s.k(m)@s.q(q)[:,:,None])[:,:,0]/H**.5; a=a.masked_fill(torch.arange(x.shape[1])[None]>=n[:,None],-1e9).softmax(1); return s.o((a[:,:,None]*s.v(m)).sum(1))
def batch(b,n=None): N=torch.randint(2,CUR[0]+1,(b,)) if n is None else torch.full((b,),n); x=torch.randint(V,(b,L)); q=(torch.rand(b)*N).long(); return x,N,q,x[torch.arange(b),q]
for name,m in (('ذاكرة واحدة',Seq()),('بص مباشر',Look())):
    CUR[0]=4; o=torch.optim.Adam(m.parameters(),1e-3); t=time.time(); k=0
    while time.time()-t<float(sys.argv[1]): x,n,q,y=batch(256); l=F.cross_entropy(m(x,n,q),y); o.zero_grad(); l.backward(); nn.utils.clip_grad_norm_(m.parameters(),1); o.step(); k+=1; CUR[0]=min(L,4+k//100)
    with torch.no_grad(): r={n:round(100*(m(*(d:=batch(2000,n))[:3]).argmax(1)==d[3]).float().mean().item(),1) for n in (2,4,8,12,16,24)}; first={n:round(100*(m((d:=batch(2000,n))[0],d[1],torch.zeros(2000).long()).argmax(1)==d[0][:,0]).float().mean().item(),1) for n in (2,4,8,12,16,24)}
    print(name,'خطوات',k,'أي كلمة',r,'أول كلمة',first,sum(p.numel() for p in m.parameters()),flush=True)
