"""Ghép các khung chém và đỡ của Kael: thân đã làm nét, bỏ cánh tay buông thõng, vẽ cánh tay nắm chuôi kiếm theo từng khung.
Toạ độ theo lưới 64 điểm của một ô, vẽ ở K = 2. Góc kiếm tính bằng độ: 0 sang phải, 90 xuống dưới."""
import numpy as np
from sharpen import N4, INK, near, shift

K,C=2,128
hexs=lambda s:[np.array([int(c[i:i+2],16) for i in(0,2,4)],float) for c in s.split()]
LEATHER=hexs('8a5c40 6c4430 4a2d24');STEEL=hexs('b4b2b0 7e7b7c 4c494e');SKIN=hexs('f0b88a d09264 965c40');BAND=hexs('e6d0a4 c0a478 8a7050');WRAP=hexs('d0ac80 a8825e 765640')
EDGE,CORE,GOLD=hexs('b4c2d8 f8fcff'),None,hexs('f4cc6c d09a3c 8a5c24')
Y,X=np.mgrid[:C,:C]+.5
# (tay x, tay y, góc kiếm, thân: U đứng thẳng / G chùng chân, độ nghiêng)
SIDE={1:[(22,35,-128,'U',-1),(25,29,-100,'U',-1),(42,40,0,'G',1),(42,43,13,'G',1),(40,47,24,'G',0),(38,48,24,'U',0)],
 2:[(37,50,32,'U',0),(41,47,8,'U',0),(44,37,-40,'G',1),(43,33,-60,'G',0),(43,34,-58,'U',0),(41,41,-42,'U',0)],
 3:[(23,31,-122,'U',-1),(27,27,-94,'U',-1),(42,42,28,'G',1),(42,45,30,'G',1),(40,48,28,'G',0),(38,48,24,'U',0)],
 5:[(40,45,-74,'U',0)]*6}
FRONT=[[(22,37,-115),(23,32,-88),(38,42,-4),(39,46,42),(37,47,62),(35,47,52)],[(33,48,72),(37,47,46),(39,43,10),(42,38,-30),(41,37,-52),(39,41,-38)],[(22,34,-102),(24,29,-80),(39,42,6),(38,46,46),(36,47,70),(35,47,58)]]
BACK=[[(42,34,-112),(44,33,-85),(48,38,-34),(48,43,4),(46,46,24),(44,46,14)],[(45,47,28),(48,44,8),(48,39,-22),(47,34,-58),(45,32,-82),(45,38,-66)],[(42,32,-108),(44,30,-86),(48,38,-28),(48,44,14),(46,47,34),(44,46,24)]]
LEAN=(0,-1,2,3,2,0)

def capsule(im,a,b,r0,r1,pal,light=(-.45,-.9)):
    """Đoạn tay tròn, sáng phía trên bên trái; viền mực do outline() lo sau."""
    a,b=np.array(a)*K,np.array(b)*K;d=b-a;L=max(1e-6,d@d);t=np.clip(((X-a[0])*d[0]+(Y-a[1])*d[1])/L,0,1)
    px,py=X-a[0]-t*d[0],Y-a[1]-t*d[1];r=(r0+(r1-r0)*t)*K;m=np.hypot(px,py)<=r;s=(px*light[0]+py*light[1])/r
    c=np.where((s>.42)[...,None],pal[0],np.where((s>-.35)[...,None],pal[1],pal[2]))
    im[m,:3]=c[m];im[m,3]=255;return m
def ring(im,m,color=INK*.9):
    e=near(m,N4)&~m;im[e,:3]=color;im[e,3]=255
def layer(): return np.zeros((C,C,4))
def over(dst,src): m=src[...,3]>0;dst[m]=src[m]
def bend(s,h,l):
    """Khuỷu tay của cánh tay hai đốt dài l; tay ngắn hơn quãng thì kéo tay lại gần."""
    s,h=np.array(s,float),np.array(h,float);d=h-s;n=np.hypot(*d)
    if n>2*l-.3: h=s+d/n*(2*l-.3);d=h-s;n=np.hypot(*d)
    u=d/max(n,1e-6);k=np.array((-u[1],u[0]))*np.sqrt(max(0,l*l-n*n/4));a,b=(s+h)/2+k,(s+h)/2-k
    return (a if a[1]-a[0]*.4>b[1]-b[0]*.4 else b),h      # khuỷu luôn trĩu xuống và lùi về sau
def sword(h,ang,size):
    o=layer();a=np.radians(ang);u,v=np.array((np.cos(a),np.sin(a))),np.array((-np.sin(a),np.cos(a)));px,py=X/K-h[0],Y/K-h[1];f=px*u[0]+py*u[1];s=px*v[0]+py*v[1]
    w=np.minimum(1.45,(size-f)*.75);blade=(f>2.2)&(f<size)&(np.abs(s)<=w);o[blade]=[*EDGE[0],255];o[blade&(np.abs(s)<.55)]=[*EDGE[1],255]
    if v[1]<0: s=-s
    o[blade&(s>.95)]=[132,146,172,255]
    grip=(f>-3)&(f<=2.2)&(np.abs(s)<.8);o[grip]=[*LEATHER[2],255]
    pom=np.hypot(f+2.9,s)<1.15;o[pom]=[*GOLD[1],255]
    g=(np.abs(f-2.4)<.85)&(np.abs(s)<3.7);o[g]=[*GOLD[1],255];o[g&(f>2.6)]=[*GOLD[0],255]
    ring(o,o[...,3]>0);return o
def arm(s,h,kind,l=7):
    o=layer();e,h=bend(s,h,l);low=STEEL if kind=='steel' else LEATHER;up=LEATHER if kind=='steel' else WRAP
    m=capsule(o,s,e,2.0,1.8,up);ring(o,m);p=layer();q=capsule(p,e,h,1.95,1.6,low)
    d=h-e;w=e+d*.28;band=q&(np.abs((X/K-w[0])*d[0]+(Y/K-w[1])*d[1])/max(1e-6,np.hypot(*d))<.75);p[band,:3]=np.where((p[band,:3]==low[0]).all(-1,keepdims=True),BAND[0],np.where((p[band,:3]==low[1]).all(-1,keepdims=True),BAND[1],BAND[2]))
    ring(p,q);over(o,p);return o,h
def fist(h):
    o=layer();m=capsule(o,h-np.array((.4,0)),h+np.array((.4,0)),1.45,1.45,SKIN);ring(o,m);return o
def shear(im,lean):
    """Nghiêng thân theo hướng chém, chân đứng yên."""
    if not lean: return im.copy()
    o=np.zeros_like(im)
    for y in range(C):
        k=int(round(lean*K*min(1,max(0,(56-y/K)/22))));o[y]=np.roll(im[y],k,0)
    return o
def ink(im):
    m=im[...,3]>250;ring(im,m)
def tunic(im,x0,x1,y0,y1):
    """Áo da ở chỗ cánh tay vừa bỏ đi, có nếp dọc và thắt lưng."""
    f=hexs('624030 5c3b2d 5c3b2d 4e3127 563629 563629 5f3e2f 523328')
    for y in range(int(y0*K),int(y1*K)):
        for x in range(int(x0*K),int(x1*K)):
            if im[y,x,3]>0: im[y,x,:3]=f[(x+y//7)%8]*(1.06-.22*(y/K-y0)/(y1-y0)) if not 48*K<=y<49.5*K else hexs('33211d')[0]
def cloak(b,back):
    """Vạt áo choàng lộ ra ở chỗ cánh tay buông cũ."""
    f=hexs('6a6e38 5c6230 747a40 525a2c' if back else '3e4628 343c24 464e2c 2e3420');t=np.clip((Y/K-40)/13,0,1);edge=35.5+3.2*t if back else 28.6-3.6*t
    m=(b[...,3]==0)&(Y>40.5*K)&(Y<53*K)&((X/K<edge)&(X/K>34) if back else (X/K>edge)&(X/K<30));k=((X-t*4).astype(int)//2)%4
    for i in range(4): b[m&(k==i),:3]=f[i]
    b[m,3]=255
def compose(body,s,spec,kind,cap=None,behind=False,size=21,arc=None,front=None,far=None):
    x,y,ang=spec;a,h=arm(s,(x,y),kind);u=np.cos(np.radians(ang));w=sword(h,ang,min(size,(62.5-h[0])/u if u>.05 else size));f=fist(h);o=layer()
    if arc is not None: over(o,arc)
    if behind: over(o,w);over(o,a);over(o,f);over(o,body)
    else:
        over(o,body)
        if far is not None: over(o,arm(far,h-np.array((np.cos(np.radians(ang)),np.sin(np.radians(ang))))*1.6,'glove')[0])
        over(o,w);over(o,a)
        if cap is not None: over(o,cap)
        over(o,f)
    if front is not None: over(o,front)
    return o
GLOW={1:'ffe282 fffadc',2:'9ddcf8 fafdff',3:'ffc24a fff6d2'}
def trail(s,h,ang,start,row,late):
    """Vệt sáng theo mũi kiếm: từ góc start tới lưỡi kiếm, dày dần về phía kiếm; late: đang tan."""
    o=layer();tip=np.array(h)+np.array((np.cos(np.radians(ang)),np.sin(np.radians(ang))))*19-s;R=np.hypot(*tip);end=np.degrees(np.arctan2(tip[1],tip[0]))
    a=np.degrees(np.arctan2(Y/K-s[1],X/K-s[0]));t=(a-start)/(end-start);q=np.hypot(X/K-s[0],Y/K-s[1]);w=(2.4 if late else 5.5)*np.clip(t,0,1)**.7*np.clip((1-t)*14,0,1)**.5
    if late: w*=np.clip((t-.25)*3,0,1)
    m=(t>0)&(t<1)&(q<R)&(q>R-w);p=hexs(GLOW[row]);o[m]=[*p[0],150 if late else 235]
    if not late: o[m&(q<R-w*.3)&(q>R-w*.8)]=[*p[1],240]
    return o
def side(act):
    """act: ảnh kael_actions đã làm nét. Vẽ lại hàng 1, 2, 3 (chém) và 5 (đỡ)."""
    out=act.copy();cell=lambda r,c:act[r*C:r*C+C,c*C:c*C+C].astype(float)
    G=cell(4,4);U=cell(2,1);U[40*K:49*K,36*K:]=0;U[39*K:49*K,int(35.5*K):42*K]=G[40*K:50*K,36*K:int(42.5*K)]
    body={}
    for n,b,s in(('U',U,(31.5,41)),('G',G,(32,41.5))):
        b[b[...,3]<250]=0;cap=layer();r=slice(int((s[1]-4)*K),int((s[1]+1.6)*K)),slice(int((s[0]-3)*K),int((s[0]+3)*K));cap[r]=b[r]
        g=(cap[...,:3].max(-1)-cap[...,:3].min(-1)>26)|(cap[...,:3].max(-1)<70);cap[g]=0
        tunic(b,s[0]-3.5,s[0]+4,s[1]+1,52.5);body[n]=(b,cap,s)
    for r,l in SIDE.items():
        for c,(x,y,ang,n,lean) in enumerate(l):
            src=cell(r,c);fx=np.where(((src[...,3]>0)&(src[...,3]<250))[...,None],src,0);b,cap,s=body[n];b=shear(b,lean);ink(b)
            k=lean*min(1,(56-s[1])/22);o=compose(b,(s[0]+k,s[1]),(x,y,ang),'steel',shear(cap,lean),arc=trail(np.array((s[0]+k,s[1])),bend((s[0]+k,s[1]),(x,y),7)[1],ang,{1:-75,2:48,3:-112}[r],r,c==3) if r<5 and c in(2,3) else None,front=fx if r==5 else None,far=(35,42) if r==5 else None)
            out[r*C:r*C+C,c*C:c*C+C]=np.clip(o,0,255).round()
    return out
def diagonal(walk):
    """walk: ảnh anim8/kael đã làm nét. Trả về 6 x 12 ô: SW, NW, NE, SE, mỗi hướng ba đòn."""
    out=np.zeros((12*C,6*C,4),np.uint8)
    for q,d in enumerate((1,3,5,7)):
        b=walk[d*C:d*C+C,:C].astype(float);left=d<4;back=d in(3,5)
        if left: b=b[:,::-1].copy()
        cut=((X>35.6*K)&(Y>40*K)&(Y<51.5*K)) if back else ((X<28.6*K)&(Y>(42.5 if left else 40.5)*K)&(Y<51.5*K));b[cut]=0
        cloak(b,back)
        cap=layer();r=(slice(35*K,int(42.5*K)),slice(23*K,30*K));cap[r]=b[r]
        for combo in range(3):
            for c in range(6):
                lean=LEAN[c];t=shear(b,lean);ink(t);k=lean*.7;x,y,ang=(BACK if back else FRONT)[combo][c]
                s=((35.5 if back else 27)+k,41.5);o=compose(t,s,(x,y,ang),'steel' if left else 'glove',shear(cap,lean) if left and not back else None,behind=back,size=17)
                out[(q*3+combo)*C:(q*3+combo+1)*C,c*C:c*C+C]=np.clip(o[:,::-1] if left else o,0,255).round()
    return out
