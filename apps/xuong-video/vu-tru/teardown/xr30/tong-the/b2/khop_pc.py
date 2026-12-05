# BƯỚC 2 (làm lại 06/12/2026, anh chốt "phối cảnh làm chuẩn"): khớp máy ảnh lỗ kim vào tờ phối cảnh b1/cat/phoi-canh.png
# CHỈ theo BÁNH (hai bánh gần + bánh trước xa) — phần tờ vẽ đúng phối cảnh; mặt mũi tờ vẽ phóng to (không lỗ kim được) nên không dùng để khớp.
# Kích thước tự do: trục 1/2/3 + nửa vệt; Ø bánh 1,79 làm thước. Ra b2/camera-pc.json; in toạ độ chiếu ngược các nét thân lên mặt hông y=−1.
# Chạy: python3 b2/khop_pc.py   · hệ xe như b2/khoi.py (x mũi→đuôi, y phải, z lên)
# tra-repo-ok: khớp nội bộ, numpy + scipy.
import os
T=os.path.dirname(os.path.abspath(__file__))
import numpy as np, json, sys
from scipy.optimize import least_squares
W,H=1090,572; R=0.895; RW=0.70
def cam(c):
    C=c[:3]; T=c[3:6]; cu=c[6]; f=c[7]
    fw=T-C; fw=fw/np.linalg.norm(fw); r=np.cross(fw,[0,0,1]); r/=np.linalg.norm(r); u=np.cross(r,fw)
    a,b=np.cos(cu),np.sin(cu); return C,fw,a*r+b*u,-b*r+a*u,f
def chieu(c,Q):
    C,fw,r,u,f=cam(c); d=np.atleast_2d(Q)-C; z=d@fw
    return np.stack([W/2+f*(d@r)/z, H/2-f*(d@u)/z],1)
def vong(x,y,z0=R,n=48):
    t=np.linspace(0,2*np.pi,n,endpoint=False); return np.stack([x+R*np.cos(t),np.full(n,y),z0+R*np.sin(t)],1)

def du(c,p):
    x1,x2,x3,yb=p; yo=yb+RW/2; e=[]
    P=chieu(c,np.array([[x1,-yo,R],[x2,-yo,R],[x3,-yo,R]]))
    e+= list((P[0]-[596,433])*2)+list(P[1]-[983,379])+list((P[2]-[1066,368])*0.5)
    for x,bb,w in ((x1,[345,652,257],2),(x2,[800,1002,265],1)):
        Q=chieu(c,np.r_[vong(x,-yo),vong(x,-yb+RW/2)]); e+=[(Q[:,0].min()-bb[0])*w,(Q[:,0].max()-bb[1])*w,(Q[:,1].min()-bb[2])*w]
    Q=chieu(c,vong(x1,yo)); e+=[(Q[:,0].min()-5),(Q[:,1].max()-467)*1.5]
    e+=[(x3-x2-2.0)*40]   # bánh 2–3 không chồng nhau: tối thiểu Ø + 0,2
    return np.array(e)
kq=[]
for fov in (25,30,35,40,45,50):
    f=W/2/np.tan(np.radians(fov/2)); best=None
    for dist in (6,9,13,18):
        for az in np.radians([-160,-145,-130,-115]):
            for el in np.radians([8,15,25]):
                C0=np.array([2+dist*np.cos(el)*np.cos(az), dist*np.cos(el)*np.sin(az), dist*np.sin(el)])
                v0=np.r_[C0,[2.5,0,1.2],0,1.45,3.58,5.61,1.325]
                try: k=least_squares(lambda v:du(np.r_[v[:7],f],v[7:]),v0,max_nfev=4000,bounds=([-60,-60,0.3,-10,-10,-5,-1,0.3,1.8,2.6,0.8],[60,60,40,15,10,6,1,4,9,12,2.5]))
                except Exception: continue
                if best is None or k.cost<best.cost: best=k
    v=best.x; r=np.abs(du(np.r_[v[:7],f],v[7:])); kq.append((best.cost,fov,v))
    print(f'fov {fov}: sai tb {r[:-1].mean():.1f} max {r[:-1].max():.0f} | x {v[7:10].round(2)} nửa vệt {v[10]:.2f}')
_,fov,v=min(kq,key=lambda t:t[0]); f=W/2/np.tan(np.radians(fov/2)); c=np.r_[v[:7],f]
print('chọn fov',fov)
json.dump({'fov':fov,'cam':c.tolist(),'x':v[7:10].tolist(),'nua_vet':v[10]},open(os.path.join(T,'camera-pc.json'),'w'))
C,fw,r,u,f=cam(c)
def nguoc(px,mat):   # tia qua pixel → giao mặt phẳng (n·X = d)
    n,dd=mat; dirv=fw*f+r*(px[0]-W/2)-u*(px[1]-H/2); t=(dd-n@C)/(n@dirv); return C+t*dirv
hong=(np.array([0,1.,0]),-1.0)
for ten,px in [('gầm hông sau bánh1',(660,322)),('gầm hông trước bánh2',(840,262)),('mép dưới đuôi',(985,262)),('mép trên đuôi',(1012,200)),
               ('đai kính giữa',(620,150)),('đai kính sau',(900,150)),('nóc cabin',(640,97)),('nóc trước',(335,125)),('vai sau trên bánh2',(950,160))]:
    print(ten, nguoc(px,hong).round(2))
