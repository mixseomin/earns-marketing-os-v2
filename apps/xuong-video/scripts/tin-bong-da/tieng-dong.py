# Tiếng động tổng hợp (0₫) cho mẫu mau-mu-cho-thang-v2: python3 tieng-dong.py ra.wav — sửa các mốc theo NHIP/CHAY của trang.
import math,random,wave,struct,sys
SR=44100;D=12.5;N=int(SR*D);buf=[0.0]*N
def add(t0,fn,dur,g=1.0):
  i0=int(t0*SR)
  for i in range(int(dur*SR)):
    if i0+i<N: buf[i0+i]+=g*fn(i/SR)
random.seed(1)
tick=lambda f:(lambda t:math.sin(2*math.pi*f*t)*math.exp(-120*t))
popf=lambda t:math.sin(2*math.pi*(300+900*t)*t)*math.exp(-25*t)
ding=lambda t:(math.sin(2*math.pi*1320*t)+.5*math.sin(2*math.pi*2640*t)+.3*math.sin(2*math.pi*1980*t))*math.exp(-3.5*t)*.6
thud=lambda t:math.sin(2*math.pi*(110-70*t)*t)*math.exp(-14*t)
def whoosh(dur):
  st={'y':0.0,'z':0.0}
  def f(t):
    x=random.uniform(-1,1); a=.08+.25*math.sin(math.pi*t/dur)
    st['y']+=a*(x-st['y']); st['z']+=.5*(st['y']-st['z'])
    return (st['y']-st['z'])*3*math.sin(math.pi*t/dur)**2
  return f
t=0.1;k=0
while t<9.2:  # tíc tắc nhanh dần tới lúc hiện tỉ số
  add(t,tick(1800 if k%2 else 1300),.06,.35); k+=1; t+=max(.11,.5-.042*t)
for x in [1.6,3.2,4.8,6.6,9.6]: add(x,popf,.25,.7)                       # đổi dáng
for x in [0.35,1.75,2.05,4.85,4.95,5.15,5.6,6.7,6.9]: add(x,whoosh(.7),.7,.55)  # đội khác chạy qua
add(9.2,ding,1.6,.8)                                                      # tỉ số
for i in range(6): add(9.95+i*.07,thud,.45,.6)                            # đổ rạp
for j in range(6): add(9.6+.45*j+.2,tick(600),.12,.25)                    # bộ xương nhún
m=max(abs(x) for x in buf); buf=[x/m*.9 for x in buf]
w=wave.open(sys.argv[1],'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
w.writeframes(b''.join(struct.pack('<h',int(x*32767)) for x in buf)); w.close()
