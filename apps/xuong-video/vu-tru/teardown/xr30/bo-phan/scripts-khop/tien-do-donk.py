# Bảng tiến độ dựng chi tiết XR-30 qua donk: mỗi cụm có bao nhiêu chi tiết, đã chấm, đạt (CÙNG luật donk-hinh.py: điểm ảnh ≥7 + lệch tâm ≤5% + tỉ cỡ 0,8–1,25; 08/12/2026 trước đây ≥6 nên hai bảng lệch nhau).
# Chi tiết bị TÁCH thì mỗi phần là một chi tiết riêng trong bảng (anh 07/12/2026: "tách thì phải thành các chi tiết
# cụ thể để tao còn xem làm sai ở đâu") + một tờ soát hinh-donk/xem-tach/<id>.png: mỗi hàng một phần, ảnh mẫu cắt | bản dựng.
import re,glob,os,json,collections,subprocess
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'hinh-donk'))
D=os.getcwd(); FONT='/System/Library/Fonts/Supplemental/Arial Unicode.ttf'
ids=sorted(i for i in {os.path.basename(p)[:-4] for p in glob.glob('../../5-chi-tiet-ve/*.png')} if re.fullmatch(r'[a-z-]+\.\d+',i))
best=collections.defaultdict(int)
for l in open('so-model.md'):
  m=re.match(r'\| ([a-z-]+\.\d+) \| (\w+) \|[^|]*\| (\d+) ',l)
  if m: best[m[1]]=max(best[m[1]],int(m[3]))
# Bản ĐANG CHỌN (bản lắp vào cụm, giống 7-ai/lap/chon.py) = hinh-donk/tot/<id>/ → lấy điểm ảnh của chính bản đó, đè số max ở trên.
# Trước 07/12/2026 chỉ lấy max mọi lượt trong so-model.md → tính cả bản chấm theo thước cũ buổi sáng và bản đã bị lượt sau ghi đè
# (ca-bin báo "đạt 6" trong khi bản đang lắp chỉ 1 chi tiết ≥6).
for mt in glob.glob('tot/*/model.txt'):
  m=re.search(r'điểm ảnh (\d+)',open(mt).read())
  if m: best[os.path.basename(os.path.dirname(mt))]=int(m[1])

def hau_chon(i):
  """Hậu tố tệp của bản đang chọn: bản tốt nhất (tot/<id>/model.txt), không có thì bản tách mới nhất."""
  mt=os.path.join('tot',i,'model.txt')
  if os.path.exists(mt):
    m=open(mt).read().split(' ·')[0].split()[0]; return ('' if m=='sonnet' else '-'+m)+'-anh'
  tj=sorted(glob.glob(f'{i}-*anh.tach.json')+glob.glob(f'{i}-anh.tach.json'),key=os.path.getmtime)
  return tj[-1][len(i):-len('.tach.json')] if tj else None

def phan(ten,hau,sau=0):
  """Cây phần tách: [(tên, mô tả ngắn, tầng, là lá?)]."""
  f=f'{ten}{hau}.tach.json'
  if not os.path.exists(f): return []
  try: P=json.load(open(f)).get('phan') or []
  except Exception: return []
  ra=[]
  for j,ph in enumerate(P):
    c=f'{ten}.{chr(97+j)}'; g=ph.get('guong')
    if isinstance(g,int) and g!=j and sau==0 and not os.path.exists(f'{c}{hau}.py'):
      ra.append((c,f"{ph.get('ten','')} (gương của .{chr(97+g)})",sau,True)); continue
    con=phan(c,hau,sau+1)
    ra.append((c,ph.get('ten',''),sau,not con)); ra+=con
  return ra

def to_soat(i,hau,ds):
  """Tờ soát: mỗi phần một hàng — mẫu cắt | bản dựng. Chỉ dựng lại khi có tệp phần mới hơn tờ cũ."""
  os.makedirs('xem-tach',exist_ok=True); ra=os.path.join('xem-tach',f'{i}.png')
  tep=[t for c,*_ in ds for t in (f'{c}{hau}.mau.png',f'{c}{hau}.png') if os.path.exists(t)]+[f'{i}{hau}.tach.json',os.path.abspath(__file__)]
  if os.path.exists(ra) and os.path.getmtime(ra)>=max(map(os.path.getmtime,tep)): return ra
  hang=[]
  for k,(c,mt,sau,la) in enumerate([(i,'CẢ KHỐI — mẫu gốc | bản dựng ghép',-1,False)]+ds):
    o=[]
    mau=f'../../5-chi-tiet-ve/{i}.png' if sau<0 else f'{c}{hau}.mau.png'
    for t,nhan in ((mau,'mẫu'),(f'{c}{hau}.png','dựng')):
      o+=['(',t,'-resize','360x260','-background','white','-gravity','center','-extent','360x260',')'] if os.path.exists(t) else ['(','-size','360x260','xc:#eee','-gravity','center','-font',FONT,'-pointsize','16','-annotate','+0+0',f'không có ảnh {nhan}',')']
    sau=max(sau,0); nhan=f"{'  '*sau}{c}{'' if la else '  (gồm các phần dưới)'}\n{'  '*sau}{mt[:60]}"
    hang.append(f'/private/tmp/xem-tach-{os.getpid()}-{k}.png')
    nen=['(','-size','420x260','xc:white','-font',FONT,'-pointsize','17','-fill','black','-gravity','west','-annotate','+10+0',nhan,')']
    if subprocess.run(['magick',*nen,*o,'+append','+repage',hang[-1]],capture_output=True).returncode:
      # ảnh đang được lượt nền ghi dở (PNG cụt) → ô xám "ảnh đang ghi", không làm sập cả bảng
      o=[x for t in ('mẫu','dựng') for x in ['(','-size','360x260','xc:#eee','-gravity','center','-font',FONT,'-pointsize','16','-annotate','+0+0',f'ảnh {t} đang ghi / hỏng',')']]
      subprocess.run(['magick',*nen,*o,'+append','+repage',hang[-1]],check=True)
  subprocess.run(['magick',*hang,'-append','+repage','-bordercolor','#ccc','-border','1',ra],check=True)
  for h in hang: os.remove(h)
  return ra

def dat_(i):
  """Đạt = đúng luật cham_id trong donk-hinh.py, đọc .kq.json của bản đang chọn (tot/<id>/)."""
  if best[i]<7: return False
  h=hau_chon(i); f=os.path.join('tot',i,f'{i}{h}.kq.json') if h else ''
  if not f or not os.path.exists(f): return False
  k=json.load(open(f)); return not k.get('loi') and k.get('lech_tam',1)<=0.05 and 0.8<=k.get('ti_co',0)<=1.25
KHO=set(open('kho.txt').read().split()) if os.path.exists('kho.txt') else set()
cum=collections.OrderedDict()
for i in ids: cum.setdefault(i.split('.')[0],[]).append(i)
T=[0,0,0,0]; to=[]
for c,l in cum.items():
  ch=[i for i in l if i in best]; dat=[i for i in ch if dat_(i)]; la=0
  for i in ch:
    h=hau_chon(i); ds=phan(i,h) if h else []
    if ds:
      n=sum(1 for x in ds if x[3]); la+=n-1
      to.append(f"  {i} tách {n} chi tiết ({best[i]}/10 cả khối) → {os.path.join(D,to_soat(i,h,ds))}")
      for cc,mt,sau,isla in ds:
        if isla: to.append(f"      {'  '*sau}{cc}  {mt[:70]}")
  T[0]+=len(l);T[1]+=len(ch);T[2]+=len(dat);T[3]+=la
  kh=[i for i in l if i in KHO and i not in dat]
  if ch: print(f"{c:12} {len(l):2} ct{f' (+{la} sau tách)' if la else ''} · chấm {len(ch)} · đạt {len(dat)}{f' · khó {len(kh)}' if kh else ''}")
print(f"TỔNG {T[0]} ct gốc → {T[0]+T[3]} ct sau tách · chấm {T[1]} · đạt {T[2]} · chưa động {len([c for c,l in cum.items() if not any(i in best for i in l)])} cụm")
if KHO: print(f"KHÓ (2 lượt liền không lên điểm → dừng lặp, chờ cách khác): {' '.join(sorted(KHO))}")
if to: print('\nCHI TIẾT TÁCH (tờ soát: mỗi hàng một phần, mẫu cắt | bản dựng):'); print('\n'.join(to))
