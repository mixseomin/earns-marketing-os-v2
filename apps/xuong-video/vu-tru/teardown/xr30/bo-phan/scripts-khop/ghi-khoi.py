# Ghi số đo đã đối chiếu + khối chiếm chỗ (khoi) vào chi-tiet.json — chạy lại được, idempotent.
import json, os
p=os.path.join(os.path.dirname(__file__),'..','chi-tiet.json'); d=json.load(open(p))
def g(k,i): return d[k][i-1]
H=lambda x,y,z:{'hop':{'x':x,'y':y,'z':z}}
O=lambda a,b,r:{'ong':{'a':a,'b':b,'r':r}}
W=lambda y,r:O([2700,y[0],700],[2700,y[1],700],r)          # đồng trục bánh trước-trái
S=lambda z,r:O([2700,860,z[0]],[2700,860,z[1]],r)          # trục giảm xóc
A=lambda y,z,rong,chan:{'cang_a':{'x0':2700,'y':y,'z':z,'rong':rong,'chan':chan}}
def dat(k,i,kt=None,khop=None,khoi=None,lap=None,**kw):
    c=g(k,i)
    if kt: c['kich_thuoc'].update(kt)
    if khop: c['khop']=khop
    if khoi is not None: c['khoi']=khoi
    if lap is not None: c['lap']=lap
    c.update(kw)

d['_xe']=d['_xe'].replace('Y=±700','Y=±500')
d['_khoi']=('KHỐI CHIẾM CHỖ (scripts-khop/kiem-khop.mjs): khoi = hình đơn giản ở GÓC TRƯỚC-TRÁI (cầu X=+2700, Y>0), toạ độ xe mm. '
 'hop = hộp x/y/z; ong = ống thẳng a→b, bán kính [trong, ngoài]; cang_a = càng chữ A (chân ở y[0], khớp cầu ở y[1], rộng giữa hai chân, bản chân). '
 'lap = chi tiết được phép chồng (lồng / bắt / xuyên có chủ ý). Mọi cặp chồng khác = lỗi số đo.')
# KHUNG
dat('khung-xuong',1,khop=g('khung-xuong',1)['khop'].replace('Y=±700','Y=±500'),khoi=[H([2100,3300],[400,600],[550,850])])
dat('khung-xuong',2,kt={'dài':800},khop='hàn giữa hai dầm dọc (khe trong 800); thanh của cầu trước/sau lùi vào trong cầu 400 để đỡ bộ chấp hành lái',khoi=[H([2220,2380],[0,400],[580,820])],lap=['khung-xuong.1','lai.1'])
dat('khung-xuong',3,kt={'dài':660,'rộng':100,'cao':500},khop='chân hàn mặt ngoài dầm dọc (Y 600–700) tại X của từng cầu; mặt ngoài mang 2 tai càng trên; đỉnh có tai chốt Ø40 vươn ra Y 860 nhận mắt trên giảm xóc',
    khoi=[H([2370,3030],[600,700],[850,1350]),H([2660,2740],[700,920],[1260,1340])],lap=['khung-xuong.1','khung-xuong.4','giam-xoc.5','giam-xoc.2'])
c=g('khung-xuong',4); c['so_luong']=24; c['kich_thuoc']={'dài':60,'rộng':60,'cao':80,'lỗ chốt':40}
dat('khung-xuong',4,khop='mỗi góc 4 tai: 2 cho càng trên trên mặt tháp treo, 2 cho càng dưới dưới mép dầm dọc; chốt Ø40 qua bạc lót càng',hinh='one small U-shaped clevis bracket made of two thick steel plates with a Ø40 pin hole',
    khoi=[H([2350,2410],[700,760],[880,960]),H([2990,3050],[700,760],[880,960]),H([2445,2505],[600,700],[400,620]),H([2895,2955],[600,700],[400,620])],lap=['khung-xuong.1','khung-xuong.3','gam-cang.1','gam-cang.2'])
dat('khung-xuong',6,kt={'rộng':1200},khop='bắt dưới hai dầm dọc (Y ±600) bằng 40 bu-lông M16; lòng chữ V chứa khối pin',khoi=[H([2100,3300],[0,600],[520,550])],lap=['khung-xuong.1'])
# CÀNG
dat('gam-cang',1,kt={'dài':420,'rộng':580},khop='hai chân chốt Ø40 (X cách nhau 580, chừa chỗ bộ chấp hành lái phía sau) vào 2 tai trên mặt tháp treo ở Y 730; khớp cầu ở Y 1150 vào đỉnh trụ đứng; lòng chữ A để lò xo giảm xóc xuyên qua',
    khoi=[A([730,1150],[880,970],580,80)],lap=['khung-xuong.4','dong-co-banh.6','gam-cang.3'])
dat('gam-cang',2,kt={'dài':500},khop='hai chân chốt Ø40 vào 2 tai dưới dầm dọc ở Y 650; thanh giằng mang mắt dưới giảm xóc ở Y 860; khớp cầu ở Y 1150 vào chân trụ đứng',
    khoi=[A([650,1150],[420,540],450,90),H([2610,2790],[820,900],[420,540])],lap=['khung-xuong.4','dong-co-banh.6','gam-cang.3','giam-xoc.5'])
dat('gam-cang',3,khoi=[O([2700,1150,880],[2700,1150,960],[0,40]),O([2700,1150,440],[2700,1150,520],[0,40])],lap=['gam-cang.1','gam-cang.2','dong-co-banh.6'])
dat('gam-cang',5,kt={'dài':590},khop='cáp cao áp từ hộp nối pin (mép dầm Y 600) men sau càng, cạnh trụ đứng, tới giắc trên mặt trong vỏ động cơ (Y 1190); thay chỗ bán trục — xe không có bán trục',
    khoi=[O([2880,600,680],[2880,1190,700],[0,35])],lap=['dong-co-banh.1','dong-co-banh.7'])
# ĐỘNG CƠ BÁNH + PHANH
dat('dong-co-banh',1,kt={'dày':200},khop='mặt trong bắt trụ đứng (Y 1230); thân Y 1230–1430 nằm trong lòng vành Ø720; mặt ngoài mang tai ngàm phanh',khoi=[W([1230,1430],[0,280])],lap=['dong-co-banh.2','dong-co-banh.3','dong-co-banh.5','dong-co-banh.6','dong-co-banh.7','gam-cang.5'])
dat('dong-co-banh',2,khoi=[W([1240,1420],[60,250])],lap=['dong-co-banh.1'])
dat('dong-co-banh',3,khoi=[W([1340,1600],[0,60])],lap=['dong-co-banh.1','dong-co-banh.4','mam.1','mam.2'])
dat('dong-co-banh',4,kt={'lỗ tâm':120},khop='lỗ Ø120 then hoa trên trục ra, Y 1440–1472 giữa vỏ động cơ và moay-ơ',khoi=[W([1440,1472],[60,240])],lap=['dong-co-banh.3','dong-co-banh.5'])
dat('dong-co-banh',5,kt={'dài':180,'rộng':70,'cao':115},khop='bắt tai ngàm trên mặt ngoài vỏ động cơ (không quay); ôm mép đĩa phanh từ bán kính 195 tới 240, nằm ngoài bích moay-ơ Ø380',
    khoi=[H([2610,2790],[1425,1495],[895,1010])],lap=['dong-co-banh.1','dong-co-banh.4'])
dat('dong-co-banh',6,khop='khớp cầu Ø80 trên (Z 920) / dưới (Z 480) nối càng trên / dưới; mặt ngoài bắt vỏ động cơ; tai lái vươn ra sau tới X 2290 nhận rô-tuyn',
    khoi=[H([2570,2830],[1070,1230],[440,960]),H([2290,2570],[1040,1070],[895,945])],lap=['dong-co-banh.1','gam-cang.1','gam-cang.2','gam-cang.3','lai.3'])
dat('dong-co-banh',7,kt={'dài':45},khop='cắm bó dây vào hộp đấu của vỏ động cơ: trên mặt trong vỏ, lệch tâm 180 mm phía trước; nhô ra Y 1190–1230, chân cắm vào vách vỏ 5 mm, không chạm rô-to (Y 1240)',khoi=[O([2880,1190,700],[2880,1235,700],[0,30])],lap=['dong-co-banh.1','gam-cang.5'])
# GIẢM XÓC (trục đứng X 2700, Y 860)
dat('giam-xoc',1,khoi=[S([560,1080],[0,45])],lap=['giam-xoc.2','giam-xoc.3','giam-xoc.5','giam-xoc.6','gam-cang.2'])
dat('giam-xoc',2,khoi=[S([920,1300],[0,16])],lap=['giam-xoc.1','giam-xoc.3','giam-xoc.5','giam-xoc.6','khung-xuong.3'])
dat('giam-xoc',3,khoi=[S([700,1220],[72,100])],lap=['giam-xoc.6'])
dat('giam-xoc',5,khoi=[O([2670,860,1300],[2730,860,1300],[0,45]),O([2670,860,560],[2730,860,560],[0,45])],lap=['giam-xoc.1','giam-xoc.2','khung-xuong.3','gam-cang.2'])
dat('giam-xoc',6,khoi=[S([690,710],[0,110]),S([1220,1240],[0,110])],lap=['giam-xoc.1','giam-xoc.2','giam-xoc.3'])
# LÁI
dat('lai',1,khoi=[O([2300,-700,920],[2300,700,920],[0,55])],lap=['khung-xuong.2','lai.2','lai.4'])
dat('lai',2,kt={'dài':300},khop='đầu trong bắt khớp cầu đầu thanh răng (Y 700), đầu ngoài (Y 1000) vặn ren vào rô-tuyn; tâm rô-tuyn ở tai lái trụ đứng (Y 1055), cùng cao Z 920 với càng trên để không tự lái khi nhún',
    khoi=[O([2300,700,920],[2300,1000,920],[0,15])],lap=['lai.1','lai.3','lai.4'])
dat('lai',3,khoi=[O([2300,950,920],[2300,1070,920],[0,20])],lap=['lai.2','dong-co-banh.6'])
dat('lai',4,khoi=[O([2300,700,920],[2300,900,920],[0,45])],lap=['lai.1','lai.2'])
# MÂM
dat('mam',1,kt={'đường kính bích':380,'dày':70},khop='lỗ Ø120 then hoa trên trục ra; bích Ø380 Y 1475–1545 mang 10 × M16 trên vòng Ø335 vào khung trong',khoi=[W([1475,1545],[60,190])],lap=['dong-co-banh.3','mam.2'])
dat('mam',2,kt={'đường kính ngoài':720},khop='10 lỗ Ø17 trên vòng Ø335 bắt bích moay-ơ; vành ngoài Ø720 hàn vào mép ngoài lòng vành (tang trống)',khoi=[W([1545,1635],[60,360])],lap=['dong-co-banh.3','mam.1','mam.11','mam.5'])
dat('mam',4,khoi=[W([1635,1755],[150,380])],lap=['mam.2','mam.5'])
dat('mam',5,khoi=[W([1560,1640],[380,420])],lap=['mam.11','mam.2','mam.4','lop.5'])
if not any(x.get('en')=='Rim barrel' for x in d['mam']):
    d['mam'].append({'ten':'Lòng vành (tang trống)','en':'Rim barrel','so_luong':1,
      'kich_thuoc':{'đường kính ngoài':760,'đường kính trong':720,'rộng':520},
      'khop':'ống thép Ø760 rộng 520 (Y 1080–1600) — chỗ ngồi tanh lốp cả hai bên; mép ngoài hàn khung trong Ø720 và mang vành ghép đoạn; lòng ống chứa trụ đứng, động cơ, phanh',
      'hinh':'one wide steel cylindrical rim barrel Ø760 × 520 wide with bead seat humps on both edges'})
i11=[x['en'] for x in d['mam']].index('Rim barrel')+1
dat('mam',i11,khoi=[W([1080,1600],[360,380])],lap=['mam.2','mam.5','lop.5'])
# LỐP
dat('lop',5,khoi=[W([1080,1600],[380,640])],lap=['mam.11','mam.5','lop.1'])
dat('lop',1,khoi=[W([1080,1600],[640,700])],lap=['lop.5'])
json.dump(d,open(p,'w'),ensure_ascii=False,indent=1); print('ghi xong, mam.11 =',i11)
