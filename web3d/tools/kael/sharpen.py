"""Làm nét Kael: phóng hình gốc 64 px (tools/kael/goc) lên 128 px, giữ nguyên dáng, màu và động tác.
Bậc thang thành nét chéo mịn, viền mảnh lại một điểm, tăng tương phản, thêm sợi tóc, nếp vải và vẽ rõ đôi mắt.
  python3 tools/kael/sharpen.py        ghi các ảnh trong public/assets
"""
from pathlib import Path
import numpy as np
from PIL import Image
def shift(a,dy,dx):
    o=np.zeros_like(a);h,w=a.shape[:2]
    o[max(dy,0):h+min(dy,0),max(dx,0):w+min(dx,0)]=a[max(-dy,0):h+min(-dy,0),max(-dx,0):w+min(-dx,0)];return o
def dist(a,b):
    d=(a[...,:3]-b[...,:3])*[.3,.59,.11];y=np.abs(d.sum(-1));c=np.abs(a[...,:3]-b[...,:3]).max(-1)*.35
    s=(a[...,3]>127)!=(b[...,3]>127);z=(a[...,3]<=127)&(b[...,3]<=127)
    return np.where(z,0,np.where(s,400,y+c))
def up(a):
    """xBR rút gọn: mỗi góc của điểm ảnh lấy màu hàng xóm khi có đường chéo chạy qua góc đó."""
    h,w=a.shape[:2];o=np.repeat(np.repeat(a,2,0),2,1).astype(float)
    S=lambda y,x:shift(a,-y,-x)
    for sy in(-1,1):
        for sx in(-1,1):
            E=a;H=S(sy,0);F=S(0,sx);I=S(sy,sx);G=S(sy,-sx);C=S(-sy,sx);B=S(-sy,0);D=S(0,-sx);F4=S(0,2*sx);I4=S(sy,2*sx);H5=S(2*sy,0);I5=S(2*sy,sx)
            e=dist(E,C)+dist(E,G)+dist(I,H5)+dist(I,F4)+4*dist(H,F)
            i=dist(H,D)+dist(H,I5)+dist(F,I4)+dist(F,B)+4*dist(E,I)
            m=(e<i)&(dist(E,F)>6)&(dist(E,H)>6)
            px=np.where((dist(E,F)<=dist(E,H))[...,None],F,H)
            yy=slice(0 if sy<0 else 1,None,2);xx=slice(0 if sx<0 else 1,None,2)
            t=o[yy,xx];t[m]=px[m];o[yy,xx]=t
    return o
def blur(a,m):
    k=[.25,.5,.25]
    n=sum(k[i+1]*k[j+1]*shift(a*m[...,None],i,j) for i in(-1,0,1) for j in(-1,0,1));d=sum(k[i+1]*k[j+1]*shift(m,i,j) for i in(-1,0,1) for j in(-1,0,1))
    return n/np.maximum(d,1e-6)[...,None]
LUM=np.array([.3,.59,.11]);N4=((1,0),(-1,0),(0,1),(0,-1));N8=N4+((1,1),(1,-1),(-1,1),(-1,-1))
INK,LASH,IRIS,WHITE,BROW=[np.array(c,float) for c in((45,27,28),(38,22,22),(70,50,40),(212,194,176),(66,40,30))]
code=lambda a:(a[...,0].astype(int)<<16)|(a[...,1].astype(int)<<8)|a[...,2].astype(int)
near=lambda m,d=N8:np.max([shift(m.astype(float),*k) for k in d],0)>0
rnd=lambda x:(np.sin(x*12.9898)*43758.5453)%1
def eyes(a,c):
    """Mắt: ở hình gốc chỉ là một hai điểm mờ, nhận ra bằng đúng mã màu của chúng rồi vẽ lại bằng các điểm nhỏ."""
    k=code(a);H,W=k.shape
    def put(y,x,v):
        if 0<=y<c.shape[0] and 0<=x<c.shape[1]: c[y,x]=v
    for code_,side in((0x66473b,'L'),(0x58443c,'R')):
        for y,x in zip(*np.where(k==code_)):
            if y<20 or (k[y,max(0,x-3):x+4]==0xc58763).sum()+(k[y,max(0,x-3):x+4]==0xa1684b).sum()==0: continue
            out=-1 if side=='L' else 1;wide=0<=x+out<W and k[y,x+out]==(0x6e574f if side=='L' else 0x8a6453)
            xs=[2*x+(1 if out<0 else 0)+out*i for i in range(4 if wide else 2)]     # từ sống mũi ra đuôi mắt
            for i,q in enumerate(xs):
                put(2*y-1,q,BROW*.6+SK*.4);put(2*y,q,LASH);put(2*y+1,q,[SK,IRIS,IRIS,WHITE][i] if wide else [IRIS,WHITE][i])
    for code_,skin in((0x8d7968,0xd5a079),(0x98806e,0xd19d77)):
        for y,x in zip(*np.where(k==code_)):
            f=-1 if x+1<W and k[y,x+1]==skin else 1
            a0,b0=(2*x,2*x+1) if f<0 else (2*x+1,2*x)
            put(2*y,a0,LASH);put(2*y,b0,LASH);put(2*y,b0-f,LASH);put(2*y+1,a0,IRIS);put(2*y+1,b0,WHITE)
SK=np.array((214,160,122),float)
def sharp(a,amt=1.25):
    a=a.astype(float)
    if not (a[...,3]>0).any(): return np.zeros((a.shape[0]*2,a.shape[1]*2,4),np.uint8)
    b=up(a);al=b[...,3];m=(al>127).astype(float);c=b[...,:3].copy();r,g,bl=c[...,0],c[...,1],c[...,2];L=c@LUM
    solid=al>250;fx=~solid;edge=(m>0)&(np.min([shift(m,*d) for d in N4],0)==0);dark=(L<44)&solid
    # viền ngoài hai điểm còn một, lớp trong nhận màu của mảng bên cạnh
    e2=(m>0)&~edge&dark&near(edge,N4);src=(m>0)&~edge&~dark&(L<190)      # không lấy màu lưỡi kiếm
    n=sum(shift(c*src[...,None],*d) for d in N8);q=sum(shift(src.astype(float),*d) for d in N8);t=e2&(q>0)
    c[t]=INK*.35+n[t]/q[t][:,None]*.65*.82
    L=c@LUM;r,g,bl=c[...,0],c[...,1],c[...,2]
    skin=(L>112)&(r>g+18)&(g>bl+12)&(r-bl>62);inn=(m>0)&~edge&solid
    lo=blur(blur(c,m),m);c+=(np.where(skin,.35,amt)*((c-lo)@LUM))[...,None]
    # sợi tóc và nếp vải: vệt dọc mảnh, bám theo đầu và thân nên không nhấp nháy khi cử động
    ys=np.where((a[...,3]>127).any(1))[0];Y,X=np.mgrid[:L.shape[0],:L.shape[1]];cx=np.round((X*m).sum()/m.sum())
    top=2*ys[0]
    hair=inn&~skin&(Y<top+26)&(r-bl>14)&(r-bl<62)&(r>g+8)&(L<92)&(L>38)
    hx=np.round((X*hair).sum()/max(1,hair.sum()));wave=np.round(np.sin((Y-top)*.32+(X-hx)*.15)*1.2)
    st=rnd((X-hx+wave)+3);c+=(hair*np.where(st>.66,15,np.where(st<.3,-11,0)))[...,None]
    arc=hair&(np.abs((Y-top)-(7+((X-hx)/9)**2*3))<1.6)&(st>.4);c+=arc[...,None]*np.array([20,14,10])
    green=inn&(g>=r-4)&(g>bl+14);f=rnd(np.round(X-cx+np.sin(Y*.18)*1.5)//1+40);c+=(green*np.where(f>.72,11,np.where(f<.25,-10,0)))[...,None]
    L=(c@LUM)[...,None];c=L+(c-L)*1.08;k=np.where(skin,1.0,1.1)[...,None];c=(c-74)*k+76
    c=np.where((edge&dark)[...,None],INK*.9,c);eyes(a,c);mouth(a,c);brow(a,c)
    blade=(b[...,:3]@LUM>205)&(b[...,2]>b[...,0]);c=np.where(blade[...,None],np.where(b[...,:1]<235,(184,197,216),(246,250,255)),c)      # lưỡi kiếm: hai mép xám, sống sáng
    c=np.where(fx[...,None],b[...,:3],c)
    return np.dstack([np.clip(c,0,255)*(al[...,None]>0),al]).round().astype(np.uint8)
def brow(a,c):
    k=code(a)
    for y,x in zip(*np.where((k==0x4e3029)|(k==0x492d25))):
        if np.isin(k[y+1,x-1:x+2],(0x8d7968,0x98806e)).any():
            c[2*y,2*x:2*x+2]=a[y-1,x,:3]*.5+BROW*.5;c[2*y+1,2*x:2*x+2]=BROW*.75+SK*.25
def mouth(a,c):
    for y,x in zip(*np.where(code(a)==0xd0946f)):
        for i in range(-1,3 if a[y,x+1,0]>200 else 2): c[2*y+1,2*x+i]=(150,88,66)
def sheet(src,dst,cell=64):
    a=np.array(Image.open(src).convert('RGBA'));h,w=a.shape[:2];ch,cw=(cell,cell) if cell else (h,w)
    o=np.zeros((h*2,w*2,4),np.uint8)
    for y in range(0,h,ch):
        for x in range(0,w,cw): o[y*2:(y+ch)*2,x*2:(x+cw)*2]=sharp(a[y:y+ch,x:x+cw])
    Image.fromarray(o).save(dst,optimize=True)
if __name__=='__main__':
    import swing
    here=Path(__file__).parent;out=here.parents[1]/'public/assets';read=lambda p:np.array(Image.open(out/p).convert('RGBA'));write=lambda a,p:Image.fromarray(a).save(out/p,optimize=True)
    for s,d,c in(('kael','anim8/kael',64),('ext','anim8/ext/kael',64),('kael_actions','hd2d/kael_actions',64),('kael_lying_head','hd2d/kael_lying_head',0)): sheet(here/'goc'/f'{s}.png',out/f'{d}.png',c)
    write(swing.side(read('hd2d/kael_actions.png')),'hd2d/kael_actions.png');write(swing.diagonal(read('anim8/kael.png')),'hd2d/kael_diag.png')
