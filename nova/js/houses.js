// Будинки району. Кожен контур із карти стає будинком свого типу: секції з під'їздами, стояки балконів, парапет, карниз, скатний дах, димарі, ліфтові будки.
// Фасад складається з модулів 3,1 м (вікно А, вікно Б, балконний блок, сходи або двері, глуха стіна); порядок модулів стіни записано одним числом, і читає його шейдер.
// Тому стіна будь-якої довжини — це два трикутники, а рівні «зблизька» й «здалеку» мають ті самі вікна, штори й балкони: коли район перебудовується, цього не видно.
// Плитки фасадів зроблено в Blender (_скрипти/facade5.py, pack_fac5.py): колір, скло, стіна й кольорові деталі окремо. Глибина вікна і тінь від укосу рахуються в шейдері.
import * as T from 'three';
import * as RL from './relief.js';
import {pin} from './geo.js';
const {min,max,abs,floor,ceil,round,hypot,sqrt}=Math,MU=3.1,NL=23;
/* --- таблиці з pack_fac5.py --- */
const MEAN=[0.558,0.552,0.536,0.444,0.438,0.417,0.113,0.064,0.05,0.445,0.434,0.397,0.58,0.574,0.558,0.459,0.453,0.438,0.555,0.548,0.533,0.443,0.348,0.253,0.558,0.552,0.529,0.416,0.404,0.376,0.551,0.544,0.521,0.482,0.469,0.441,0.515,0.516,0.507,0.473,0.474,0.472,0.418,0.418,0.41,0.377,0.365,0.342,0.472,0.466,0.444,0.5,0.5,0.48,0.429,0.423,0.411,0.385,0.379,0.365],
 DEP=[0.17,0.17,0.13,0.13,0.2,0.2,0.15,0.15,0.17,0.17,0.2,0.2,0.1,0.1,0.1,0.1,0.05,0.05,0,0.14],
 RECT=[258,290,742,790,161,290,839,790,145,33,855,760,268,540,732,873,0,0,0,0,258,290,742,790,161,290,839,790,145,33,855,760,281,47,719,760,0,0,0,0,213,290,787,790,298,290,702,790,145,33,855,760,268,540,732,873,0,0,0,0,213,290,787,790,298,290,702,790,145,33,855,760,281,47,719,760,0,0,0,0,261,293,739,800,186,293,814,800,145,33,855,760,300,183,700,833,0,0,0,0,261,293,739,800,186,293,814,800,145,33,855,760,300,47,700,767,0,0,0,0,261,293,739,800,339,293,661,800,145,33,855,760,300,183,700,833,0,0,0,0,261,293,739,800,339,293,661,800,145,33,855,760,300,47,700,767,0,0,0,0,177,113,823,833,364,267,829,833,119,27,881,817,194,0,806,1000,0,0,0,0,52,40,948,873,52,40,948,873,129,300,871,817,194,33,806,800,0,0,0,0,194,140,806,860,152,83,848,860,113,27,887,833,339,67,661,900,0,0,0,0,39,33,961,900,39,33,961,900,39,33,961,900,177,27,823,833,0,0,0,0,281,300,719,773,194,300,806,773,145,33,855,760,384,433,616,733,0,0,0,0,281,300,719,773,194,300,806,773,145,33,855,760,332,73,668,773,0,0,0,0,281,300,719,773,194,300,806,773,145,33,855,760,384,433,616,733,0,0,0,0,281,300,719,773,194,300,806,773,145,33,855,760,332,73,668,773,0,0,0,0,90,287,910,873,274,287,726,873,113,100,887,900,194,17,806,950,0,0,0,0,90,287,910,873,274,287,726,873,113,40,887,900,194,47,806,817,0,0,0,0,45,307,955,867,274,287,726,873,113,100,887,900,194,17,806,950,0,0,0,0,45,307,955,867,274,287,726,873,113,40,887,900,194,47,806,817,0,0,0,0,319,207,681,807,171,207,829,807,306,20,694,807,339,167,661,767,0,0,0,0,300,250,700,817,161,167,839,817,258,17,742,850,129,17,871,850,0,0,0,0,319,207,681,807,171,207,829,807,306,20,694,807,339,167,661,767,0,0,0,0,300,250,700,817,161,167,839,817,258,17,742,850,129,17,871,850,0,0,0,0,0,250,1000,750,0,250,1000,750,16,33,984,967,0,0,0,0,0,0,0,0,13,60,987,907,13,60,987,907,177,13,823,817,339,13,661,717,0,0,0,0,0,517,1000,817,0,0,0,0,16,33,984,967,0,0,0,0,0,0,0,0,13,60,987,907,64,17,936,917,177,13,823,817,339,13,661,717,0,0,0,0,145,500,855,783,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,145,500,855,783,48,13,952,873,48,13,952,873,339,17,661,700,0,0,0,0,145,500,855,783,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,87,13,913,707,87,13,913,707,87,13,913,707,339,17,661,700,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,32,107,968,740,32,107,968,740,32,17,968,740,177,17,823,740,0,0,0,0,32,107,968,740,32,107,968,740,32,17,968,740,177,17,823,740,0,0,0,0];
const RMEAN=[0.461,0.443,0.424,0.465,0.472,0.478,0.334,0.327,0.305,0.346,0.342,0.335];
const DP=DEP.slice(0,18).concat(0,0,0,0,DEP[19]),MN=[...MEAN.slice(0,54),...RMEAN,...MEAN.slice(57,60)],RC=[...RECT.slice(0,18*40),...Array(160).fill(0),...RECT.slice(19*40)];
const LIN=h=>{const c=new T.Color(h);return[c.r,c.g,c.b]},PAL=o=>{for(const k in o)o[k]=o[k].split(' ').map(h=>LIN('#'+h));return o};
const TINT=PAL({p1:'cfc9bd c6c9c6 d3c6ae bcc3c6 cfbcab c2c6b5 d8d0be',p2:'dcd8cc d3d6d4 dfd3bd c9d0d2 d9cbb9',b1:'9a705c a67a62 8c5f4e b08a70',b2:'d2ccbb d8cfba c9c1af d9c7a5',n1:'e6e1d7 dad2c4 cfc5b5 e0d5bf b9b5ae c8a88b',n2:'938d86 cfc9be b39c84 a88874 c8b9a2',
  h1:'e2d8c1 d8c79f e4e1d7 ccb796 d5cabb c4ccbb d8b68b cfa98a',h2:'c6b698 b29a80 9c7a69 cbc3b1 a98b72 bfae94',u1:'dfd4bb d5cdbd dac69b ccd1cd d9bfa0',u2:'cdc7ba c6c2b8 d4c8b0',o1:'d8c8a3 c9b38b ccbdac b7beb1 d2b196 beac96 d8d0bf c6a387 b9b0a4 d9c390',o2:'c9b998 bba888 beb2a3 aeb2a6 c4a78e b3a592',
  s1:'cfd0cd bdc1c3 d8d1c4 c9c3b8',s2:'c9c7c2 b5b9ba d2c9b6',g1:'aeb0ae a8b2b6 b7ab98 9da89f',g2:'b3ab9d aaa59b c0b29c b59a86',tile:'84604f 8f6856 70524a 63544c 986b57',fold:'7f8588 5f4d47 6d4d44 5a645d 9d9f9d 7d5f53',slate:'989790 8b8a85 a3a099',ang:'8d9293 7b8082 9a9a94 716d69 84706a 6f7a74',bit:'767678 878683 666669 918f8a'});
const NM=['p1','p2','b1','b2','n1','n2','h1','h2','u1','u2','o1','o2','s1','s2','g1','g2'],BASE={panel:0,brick:2,new:4,house:6,public:8,old:10,shop:12,shed:14},FH={panel:3,brick:3,new:3,house:2.9,public:3.4,old:3.75,shop:4,shed:3},VT=22,TILE=18,FOLD=19,SLAT=20,BIT=21;
const CON=LIN('#a9a59c'),CON2=LIN('#8d8a84'),MET=LIN('#8f9496'),WHT=LIN('#dcdad3'),DRK=LIN('#3b3c3e'),BRC=LIN('#8b6b5b'),WOOD=LIN('#7a5439'),CAPS=[LIN('#8b8e8e'),LIN('#6f6a66'),LIN('#a8a49b')],SIGN=['#2f5d3f','#8a3029','#2b4a70','#b98a34','#3a3b3d','#cfc9bb','#5f4560'].map(LIN);
/* порядок модулів: [з боку під'їздів, з іншого боку] */
const PAT={panel:[['0213120','0210012'],['1203021','102201'],['003002','200200'],['2031302','22010']],brick:[['013102','0210'],['00311','0120'],['20302','02001']],new:[['0203020','201020'],['1213121','212101'],['2230','2201'],['02320','02020']],old:[['0020','0020'],['010','010'],['00200','000'],['0','0']],
  house:[['130','010'],['031','100'],['00','01']],public:[['0001','000'],['00','0001'],['0011','00']],shop:[['01210','4014'],['0102','4434'],['1021','0144']]};
/* однаковий у JS і в шейдері: за ним ставляться балкони, штори, світло */
const hs=(a,b,c)=>{let x=Math.imul(a,374761393)+Math.imul(b,668265263)+Math.imul(c,1274126177)|0;x=Math.imul(x^x>>>13,1274126177);x^=x>>>16;return(x&65535)/65536};
const rnd=s=>{let a=s*4294967296>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
const balk=(bs,ix,fl,sd)=>{                                             // [є, відкритий, шар, колонка] для балкона стояка ix на поверсі fl
  if(!bs||fl<1)return null;if(bs==1)return[hs(ix,fl,sd+5)<(sd&7)*.06,16,hs(ix,fl,sd+9)<.45?floor(hs(0,0,sd+9)*5):floor(hs(ix,fl,sd+11)*5)];if(bs==5)return fl<4&&hs(ix,fl,sd+5)<.6?[true,17,4]:null;return[bs==4,17,bs-2]};

/* ---------- поверхи: у плитках висота часто дорівнює ceil(поверхи × 3,66) ---------- */
export function levels(b){if(b.fl>0)return b.fl;const h=b.h,n=floor(h/3.66+1e-6);if(h==5)return 1;return n>0&&ceil(n*3.66)==h?n:max(1,round(h/3))}
const low=b=>levels(b)*3.1+1;                                          // висота сусіда, не зводячи його проєкт
export function height(b){const d=D.get(b);return d?d.top:max(b.H||0,levels(b)*3+1)}

/* ---------- контури ---------- */
const area=r=>{let a=0;for(let i=0,j=r.length-1;i<r.length;j=i++)a+=r[j][0]*r[i][1]-r[i][0]*r[j][1];return a/2};
function clean(r){                                                      // без подвійних точок і зайвих точок на прямій
  let o=[];for(const p of r){const q=o[o.length-1];if(!q||hypot(p[0]-q[0],p[1]-q[1])>.15)o.push(p)}while(o.length>1&&hypot(o[0][0]-o[o.length-1][0],o[0][1]-o[o.length-1][1])<=.15)o.pop();
  for(let g=1;g&&o.length>3;){g=0;for(let i=0;i<o.length&&o.length>3;i++){const a=o[(i+o.length-1)%o.length],b=o[i],c=o[(i+1)%o.length],x=b[0]-a[0],y=b[1]-a[1],u=c[0]-b[0],v=c[1]-b[1];if(abs(x*v-y*u)<.035*hypot(x,y)*hypot(u,v)){o.splice(i,1);g=1;i--}}}
  return o}
const edges=r=>r.map((p,i)=>{const q=r[(i+1)%r.length],dx=q[0]-p[0],dy=q[1]-p[1],L=hypot(dx,dy)||1e-6;return{x:p[0],y:p[1],dx:dx/L,dy:dy/L,nx:-dy/L,ny:dx/L,L}});   // n — усередину будинку
function vel(a,b,wa,wb){const d=a.nx*b.ny-a.ny*b.nx;if(abs(d)<.03){const s=a.nx*b.nx+a.ny*b.ny;return s>0?[a.nx*wa,a.ny*wa]:[0,0]}return[(wa*b.ny-wb*a.ny)/d,(wb*a.nx-wa*b.nx)/d]}
function offset(r,d){const E=edges(r),n=r.length;return r.map((p,i)=>{const j=(i+n-1)%n,a=typeof d=='number'?d:d[j],b=typeof d=='number'?d:d[i];let[x,y]=vel(E[j],E[i],a,b);const l=hypot(x,y),m=2.6*max(abs(a),abs(b));if(l>m){x*=m/l;y*=m/l}return[p[0]+x,p[1]+y]})}
function tri(rings){const v=rings.map(r=>r.map(p=>new T.Vector2(p[0],p[1])));let f;try{f=T.ShapeUtils.triangulateShape(v[0],v.slice(1))}catch(e){return null}return{p:rings.flat(),f}}
/* скатний дах: контур рухається всередину, поки грані не зійдуться (прямий кістяк). Вага ребра 0 — фронтон або брандмауер, 1 — схил */
function skeleton(rings,W,maxD){
  let L=rings.map((r,k)=>edges(r).map((e,i)=>({x:e.x,y:e.y,e:{...e,w:W[k][i],k:k+':'+i}})));const F=new Map(),same=(a,b,c)=>{const t=(b[2]-a[2])/(c[2]-a[2]);return abs(a[0]+(c[0]-a[0])*t-b[0])<.004&&abs(a[1]+(c[1]-a[1])*t-b[1])<.004},
    face=(e,p)=>{const L=(F.get(e.k)||F.set(e.k,{e,p:[]}).get(e.k)).p;for(const g of L)if(hypot(g[3][0]-p[0][0],g[3][1]-p[0][1],g[3][2]-p[0][2])<.004&&hypot(g[2][0]-p[1][0],g[2][1]-p[1][1])<.004&&same(g[0],p[0],p[3])&&same(g[1],p[1],p[2])){g[2]=p[2];g[3]=p[3];return}L.push(p)};let t=0,S=0;const want=rings.reduce((s,r)=>s+area(r),0);
  for(let it=0;L.length&&it<160;it++){
    let dt=maxD-t,ev=null;
    for(const l of L){const n=l.length;for(let i=0;i<n;i++){const a=l[(i+n-1)%n].e,b=l[i].e;[l[i].u,l[i].v]=vel(a,b,a.w,b.w)}}
    for(const l of L){const n=l.length;for(let i=0;i<n;i++){const p=l[i],q=l[(i+1)%n],e=p.e,len=(q.x-p.x)*e.dx+(q.y-p.y)*e.dy,k=(p.u-q.u)*e.dx+(p.v-q.v)*e.dy;if(k>1e-6){const s=max(0,len/k);if(s<dt){dt=s;ev=null}}}}
    for(const l of L){const n=l.length;for(let i=0;i<n;i++){const a=l[(i+n-1)%n].e,p=l[i],b=p.e;if(a.dx*b.dy-a.dy*b.dx>-.02)continue;       // увігнутий кут може розрізати контур навпіл
      for(const m of L)for(let j=0;j<m.length;j++){if(m==l&&(j==i||j==(i+n-1)%n))continue;const o=m[j],q=m[(j+1)%m.length],e=o.e,d=(p.x-o.x)*e.nx+(p.y-o.y)*e.ny,c=e.w-(p.u*e.nx+p.v*e.ny);if(c<1e-6||d<-1e-6)continue;const s=d/c;if(s>=dt-1e-6)continue;
        const x=p.x+p.u*s,y=p.y+p.v*s,g=(x-o.x-o.u*s)*e.dx+(y-o.y-o.v*s)*e.dy,h=(q.x+q.u*s-x)*e.dx+(q.y+q.v*s-y)*e.dy;if(g<-.001||h<-.001)continue;dt=s;ev={l,i,m,j}}}}
    dt=max(0,dt);
    for(const l of L){const n=l.length,N=l.map(p=>[p.x+p.u*dt,p.y+p.v*dt]);if(dt>1e-4)for(let i=0;i<n;i++){const p=l[i],j=(i+1)%n,q=l[j],a=[p.x,p.y,t],b=[q.x,q.y,t],c=[...N[j],t+dt],d=[...N[i],t+dt];S+=((b[0]-a[0])*(d[1]-a[1])-(b[1]-a[1])*(d[0]-a[0])+(c[0]-b[0])*(d[1]-b[1])-(c[1]-b[1])*(d[0]-b[0]))/2;face(p.e,[a,b,c,d])}l.forEach((p,i)=>{[p.x,p.y]=N[i]})}
    t+=dt;if(t>=maxD-1e-4)break;
    if(ev){const{l,i,m,j}=ev,v=l[i],R=(a,s)=>[...a.slice(s),...a.slice(0,s)];if(l==m){const r=R(l,i),k=(j-i+l.length)%l.length;L=L.filter(x=>x!=l);L.push([{x:v.x,y:v.y,e:l[j].e},...r.slice(k+1)],r.slice(0,k+1).map(p=>({...p})))}
      else{const a=R(l,i),b=R(m,(j+1)%m.length);L=L.filter(x=>x!=l&&x!=m);L.push([...a,{x:v.x,y:v.y,e:m[j].e},...b])}}
    for(const l of L)for(let i=0;i<l.length&&l.length>2;i++){const q=l[(i+1)%l.length];if(hypot(q.x-l[i].x,q.y-l[i].y)<.012){l.splice(i,1);i=-1}}
    L=L.filter(l=>l.length>2&&abs(area(l.map(p=>[p.x,p.y])))>.02);
  }
  const caps=L.map(l=>l.map(p=>[p.x,p.y])),ca=caps.reduce((s,r)=>s+area(r),0);if(abs(S+ca-want)>.05*want+.5)return null;
  return{F:[...F.values()],caps,t}}

/* ---------- що довкола: щільність забудови, проїзди, магазини на перших поверхах ---------- */
const NET=new WeakMap();
function net(G){let n=NET.get(G);if(!n)NET.set(G,n={b:0,r:0,p:0,c:new Map(),d:new Map(),s:new Set()});const key=(x,y,s)=>floor(x/s)*8192+floor(y/s);
  for(;n.b<G.B.length;n.b++){const b=G.B[n.b],k=key((b.bb[0]+b.bb[2])/2,(b.bb[1]+b.bb[3])/2,100);n.c.set(k,(n.c.get(k)||0)+(b.a||0))}
  for(;n.r<G.roads.length;n.r++){const r=G.roads[n.r],w={service:.55,minor:.8,tertiary:1,secondary:1.3,primary:1.5}[r.c];if(!w)continue;let rest=0;for(let i=1;i<r.l.length;i++){const a=r.l[i-1],b=r.l[i],L=hypot(b[0]-a[0],b[1]-a[1]);let s=rest;for(;s<L;s+=9){const x=a[0]+(b[0]-a[0])*s/L,y=a[1]+(b[1]-a[1])*s/L,k=key(x,y,36);(n.d.get(k)||n.d.set(k,[]).get(k)).push(x,y,w)}rest=s-L}}
  for(;n.p<G.pois.length;n.p++){const p=G.pois[n.p];if(/shop|super|conven|pharm|bank|cafe|rest|fast|bar|bakery|butcher|cloth|hair|beauty|post|alcohol|atm/.test(p.c+' '+p.s)){const b=G.inside(p.x,p.y);b&&n.s.add(b)}}
  return n}
const cover=(n,x,y)=>{const i=floor(x/100),j=floor(y/100);let s=0;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)s+=n.c.get((i+a)*8192+j+b)||0;return s/9e4};
const road=(n,x,y)=>{const i=floor(x/36),j=floor(y/36);let m=60;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const l=n.d.get((i+a)*8192+j+b);if(l)for(let k=0;k<l.length;k+=3){const d=hypot(l[k]-x,l[k+1]-y)*l[k+2];if(d<m)m=d}}return m};

/* ---------- проєкт будинку: один на будинок, однаковий для обох рівнів ---------- */
const D=new WeakMap();
function design(b,G,N,own){
  const key=(own?'o':'')+(own&&b.H||b.h),was=D.get(b);if(was&&was.key==key)return was;
  const s=b.s,sd=floor(s*65535),cx=(b.bb[0]+b.bb[2])/2,cy=(b.bb[1]+b.bb[3])/2,q=rnd(s),A=b.a||abs(area(b.r[0]));let k=b.k in BASE?b.k:'public',fl=levels(b);if(own&&b.H)fl=max(fl,round((b.H-1)/3));
  const cv=N?cover(N,cx,cy):0;if(cv>.30&&fl>1&&fl<7&&k!='shop'&&k!='new'&&k!='shed'&&A>90)k='old';
  if(k=='house'&&fl==1&&A>105&&q()<.35)fl=2;if(k=='shed')fl=A<260?1:max(1,round(fl*3.6/3));if(k=='shop'&&fl>4)k='public';
  const small=k=='shed'&&A<260;let v=q()<.5?0:1;if(k=='shed')v=A<260?1:0;if(k=='shop')v=A<600?1:0;if(k=='old')v=q()<.62?0:1;if(k=='brick')v=q()<.42?0:1;if(k=='house')v=q()<.64?0:1;if(k=='public')v=fl>3?1:v;const up=BASE[k]+v,tl=TINT[NM[up]],tc=tl[floor(q()*tl.length)];
  let fh=own?3:FH[k];if(small)fh=A<42?2.35:2.75;else if(k=='shed'&&fl==1)fh=4.2;if(k=='shop'&&A<130)fh=3.1;const z0=b.m||0,H=max(z0+2.2,fl*fh)+s*.06,nf=max(1,fl-round(z0/fh));
  let R=b.r.map(clean).filter(r=>r.length>2);if(!R.length)R=[b.r[0]];R=R.map((r,i)=>(area(r)>0)==(i==0)?r:[...r].reverse());const eps=.02+s*.07,R0=R;R=R.map(r=>offset(r,eps));if(area(R[0])<=0)R=R0;
  /* стіни зводяться в «прогони»: пряма стіна або плавна дуга */
  const runs=[],ES=R.map(edges);let ri=0;
  ES.forEach((E,h)=>{const n=E.length,cr=i=>{const a=E[(i+n-1)%n],c=E[i];return a.dx*c.dy-a.dy*c.dx},soft=i=>{const a=E[(i+n-1)%n],c=E[i];return abs(cr(i))<.31&&a.dx*c.dx+a.dy*c.dy>0&&min(a.L,c.L)<9};let i0=0;while(i0<n&&soft(i0))i0++;if(i0==n)i0=0;
    for(let c=0;c<n;){const L=[(i0+c)%n];c++;while(c<n&&soft((i0+c)%n)){L.push((i0+c)%n);c++}const e=L.map(i=>E[i]),len=e.reduce((t,x)=>t+x.L,0),m=e[e.length>>1],r={h,I:L,E:e,L:len,id:ri++,x:m.x+m.dx*m.L/2,y:m.y+m.dy*m.L/2,nx:-m.nx,ny:-m.ny,c0:cr(L[0])<-.3,c1:cr((L[L.length-1]+1)%n)<-.3};
      if(G&&e.length==1&&len>1.6){let c=0,l=0;for(const f of[.25,.75]){const nb=G.inside(m.x+m.dx*len*f+r.nx*.8,m.y+m.dy*len*f+r.ny*.8);if(nb&&nb!=b){c++;if(k!='old'&&low(nb)<H*.7)l++}}r.party=c==2&&l<2;r.near=c>0}runs.push(r)}});
  const free=runs.filter(r=>!r.party&&r.L>4),mx=free.reduce((m,r)=>max(m,r.L),0);let fr=null,best=1e9;for(const r of free){if(r.h&&free.some(q=>!q.h))continue;const o=(N?road(N,r.x+r.nx*6,r.y+r.ny*6):30)-r.L*.55+(r.L<mx*.45?14:0);if(o<best){best=o;fr=r}}
  const shop=N&&N.s.has(b),pt=PAT[k==='shed'?'house':k],pr=pt[floor(q()*pt.length)],bs=k=='panel'?1:k=='brick'?1:k=='new'?2+floor(q()*3):k=='old'?5:0,street=k=='old'?q()<.6||shop:shop||(k=='new'&&q()<.45)||(k=='panel'&&q()<.08);
  for(const r of runs){const L=r.L,one=r.E.length==1;let n=round(L/MU);r.mw=n?L/n:MU;r.mg=0;if(one&&n&&abs(r.mw/MU-1)>.10){n=floor(L/MU);r.mw=MU;r.mg=(L-n*MU)/2}r.front=!!fr&&(r==fr||(r.nx*fr.nx+r.ny*fr.ny>.75&&!r.party&&L>6));r.n=n;let P='4';
    if(!n||r.party||L<2.3)P='4';
    else if(k=='shed'){if(small)P=r==fr?(A<42?(n>1?'34':'3'):q()<.5?'1':'2'):'4';else P=r.front?['0010','0200','0003'][floor(q()*3)]:L>16?'0':'4'}
    else if(k=='house'){const f=r==fr;P=n==1?(f?'3':'0'):n==2?(f?'30':q()<.5?'01':'04'):pr[1];if(f&&n>2&&n<9){P=[...Array(n)].map((_,j)=>pr[1][j%pr[1].length].replace('3','0'));P[q()<.5?1:n-2]='3';P=P.join('')}else P=n>8?P.replace('3','0'):P}
    else if(k=='shop')P=r.front?(n==1?'2':n==2?'02':pr[0]):pr[1];
    else{const f=r==fr||(r.front&&(k=='panel'||k=='brick'||k=='new')&&L>18),end=L<mx*.5&&n<6&&!f&&!(fr&&abs(r.nx*fr.nx+r.ny*fr.ny)>.7);if(end&&k!='old'&&k!='public'&&!(k=='new'&&(runs.length>8||q()<.5))){const h=k=='new'||fl>10?.35+q()*.65:q();P=n==1?(h<.6?'4':'1'):n==2?(h<.45?'44':h<.8?'04':'11'):n==3?(h<.34?'4':h<.7?'404':'040'):n==4?(h<.25?'4':h<.7?'4004':'0110'):(h<.3?'4':h<.7?'40104':'01010')}else P=pr[f?0:1];
      if(r==fr&&n>1&&n<=8&&k!='house'){const a=[...Array(n)].map((_,j)=>P[(j+(((P.length-n%P.length)%P.length)>>1))%P.length]);if(!a.includes('3'))a[n>>1]='3';P=a.join('')}}
    const per=P.length,ph=((per-(n%per))%per)>>1;r.per=per;r.dig=[...Array(per)].map((_,j)=>+P[(j+ph)%per]);r.code=r.dig.reduce((t,d,j)=>t+d*8**j,0);r.uid=ceil(r.id*64/per)*per;
    r.gr=k=='shop'&&A<600?VT:street&&!r.party&&k!='shop'&&k!='public'&&k!='house'&&(k=='old'?r==fr||r.front:r.front?k=='new'&&s<.5:L>12)?VT:up;r.bs=r.party?0:bs}
  /* дах */
  const nv=R.reduce((t,r)=>t+r.length,0);let roof=null,lay=BIT,sl=.6,md=30,ov=.45;
  if(nv<=(k=='old'?36:26)&&!b.m){if(k=='house'){sl=.55+q()*.35;lay=[TILE,TILE,FOLD,SLAT,TILE][floor(q()*5)];md=9}else if(k=='old'&&q()<.86){sl=.5+q()*.25;lay=[TILE,FOLD,FOLD,TILE,FOLD][floor(q()*5)];md=6.5;ov=.5}else if(k=='brick'&&fl<6&&q()<.5||k=='panel'&&fl<4){sl=.36;lay=q()<.7?SLAT:FOLD;md=9;ov=.5}
    else if(k=='public'&&fl<4&&q()<.45){sl=.38;lay=q()<.5?SLAT:FOLD;md=9;ov=.5}else if(k=='shed'&&(small?A<60&&q()<.6:q()<.55)){sl=small?.3:.16;lay=small?SLAT:FOLD;md=14;ov=.25}else if(k=='shop'&&A<420&&fl<3&&q()<.5){sl=.3;lay=FOLD;md=9;ov=.4}else sl=0;
    if(sl){const W=R.map((r,h)=>r.map(()=>1));for(const r of runs)if(r.E.length==1){const n=R[r.h].length,i=r.I[0],E=ES[r.h],a=E[(i+n-1)%n],c=E[(i+1)%n],e=E[i],sq=abs(a.dx*e.dx+a.dy*e.dy)<.25&&abs(c.dx*e.dx+c.dy*e.dy)<.25,cv=a.dx*e.dy-a.dy*e.dx>.5&&e.dx*c.dy-e.dy*c.dx>.5;r.gw=0;
        if(r.party&&k=='old')r.gw=1;else if(sq&&cv&&e.L<(a.L+c.L)*.5*.98&&e.L<13&&(k=='house'?s<.72:k=='shed'))r.gw=2;if(r.gw)W[r.h][i]=0}
      if(W.flat().every(w=>!w))W.forEach(w=>w.fill(1));const o=W.map((w,h)=>w.map((x,i)=>{const r=runs.find(r=>r.h==h&&r.gw==1&&r.I[0]==i);return x?-ov:r?0:-.32})),RO=R.map((r,h)=>offset(r,o[h])),sk=skeleton(RO,W,md)||(W.forEach(w=>w.fill(1)),runs.forEach(r=>r.gw=0),skeleton(R.map(r=>offset(r,-ov)),R.map(r=>r.map(()=>1)),md));if(sk)roof={...sk,sl,z:H-ov*sl+.03,ov,W}}}
  const tp=TINT[k=='shed'&&lay==FOLD?'ang':lay==TILE?'tile':lay==FOLD?'fold':lay==SLAT?'slate':'bit'];if(!roof)lay=BIT;const rc=tp[floor(q()*tp.length)],pa=roof?0:k=='new'?.95:k=='shed'?.12:k=='house'?.2:k=='shop'?.6:.5,cap=CAPS[floor(q()*3)];
  const e0=fr?fr.E[0]:ES[0].reduce((a,e)=>e.L>a.L?e:a),d={key,ax:[e0.dx,e0.dy],b,k,fl:nf,fh:(H-z0)/nf,z0,H,up,tc,R,runs,fr,roof,lay,rc,pa,cap,sd,A,cx,cy,small,bs,own:!!own,sg:SIGN[floor(q()*SIGN.length)],flat:roof?null:tri(R),top:roof?roof.z+roof.t*roof.sl:H+pa};D.set(b,d);return d}

/* ---------- збирач вершин ---------- */
class Mesh{constructor(n=60000){this.cap=n;this.n=0;this.m=0;this.P=new Float32Array(n*3);this.F=new Float32Array(n*7);this.N=new Int8Array(n*4);this.C=new Uint8Array(n*4);this.I=new Uint32Array(n*2);this.bb=[1e9,1e9,1e9,-1e9,-1e9,-1e9];this.r=this.g=this.b=0;this.kx=0;this.ky=0;this.aid=0;this.sd=0;this.zb=0;this.dn=0}
  reset(){this.n=this.m=0;this.bb=[1e9,1e9,1e9,-1e9,-1e9,-1e9];return this}
  need(k){if(this.n+k<this.cap)return;this.cap=max(this.cap*2,this.n+k);for(const[a,s]of[['P',3],['F',7],['N',4],['C',4],['I',2]]){const o=this[a];this[a]=new o.constructor(this.cap*s);this[a].set(o)}}
  col(c,k=1){this.r=min(255,sqrt(c[0]*k)*255);this.g=min(255,sqrt(c[1]*k)*255);this.b=min(255,sqrt(c[2]*k)*255);return this}
  mode(code,up,gr,per,md,bs=0,nf=0){this.kx=code;this.ky=up+gr*32+per*1024+md*16384+bs*65536+(nf<32?nf:0)*524288;return this}
  plain(c,f=0,k=1){this.col(c,k);this.kx=f;this.ky=2*16384;return this}
  v(x,y,z,a,b,c,u,w,o){if(RL.on){if(z<.012&&z>-.001&&w===0&&c<=0)z=min(z,RL.h(x,y)-this.zb-.25);z+=this.zb}   /* ґанок, стовпчики й усе, що стояло на нулі, дотягуються до землі */
    const i=this.n++,f=i*7,F=this.F,P=this.P;F[f+6]=this.zb-this.dn;P[i*3]=x;P[i*3+1]=z;P[i*3+2]=-y;F[f]=u;F[f+1]=w;F[f+2]=this.kx;F[f+3]=this.ky;F[f+4]=this.aid;F[f+5]=this.sd;const j=i*4,N=this.N,C=this.C;N[j]=a*127;N[j+1]=c*127;N[j+2]=-b*127;C[j]=this.r;C[j+1]=this.g;C[j+2]=this.b;C[j+3]=o*255;const B=this.bb;if(x<B[0])B[0]=x;if(z<B[1])B[1]=z;if(-y<B[2])B[2]=-y;if(x>B[3])B[3]=x;if(z>B[4])B[4]=z;if(-y>B[5])B[5]=-y;return i}
  q(){const n=this.n,I=this.I;I[this.m++]=n-4;I[this.m++]=n-3;I[this.m++]=n-2;I[this.m++]=n-4;I[this.m++]=n-2;I[this.m++]=n-1}
  /* стіна від p до q, назовні — праворуч від руху */
  w(x0,y0,x1,y1,z0,z1,u0=0,u1=0,v0=0,v1=0,ob=1,ot=1){this.need(4);const dx=x1-x0,dy=y1-y0,L=hypot(dx,dy)||1,a=dy/L,b=-dx/L;this.v(x0,y0,z0,a,b,0,u0,v0,ob);this.v(x1,y1,z0,a,b,0,u1,v0,ob);this.v(x1,y1,z1,a,b,0,u1,v1,ot);this.v(x0,y0,z1,a,b,0,u0,v1,ot);this.q()}
  /* горизонтальний чотирикутник; точки проти годинникової, якщо дивитись згори */
  f(ax,ay,bx,by,cx,cy,dx,dy,z,up=1,o=1){this.need(4);const p=(x,y)=>this.v(x,y,z,0,0,up,x/15.5,y/12,o);if(up>0){p(ax,ay);p(bx,by);p(cx,cy);p(dx,dy)}else{p(ax,ay);p(dx,dy);p(cx,cy);p(bx,by)}this.q()}
  /* довільні чотири точки [x,y,z] з власною нормаллю */
  p4(a,b,c,d,uv,o=1,nr=0){if(nr){this.need(4);[a,b,c,d].forEach((p,i)=>this.v(p[0],p[1],p[2],nr[0],nr[1],nr[2],uv[i*2],uv[i*2+1],o));this.q();return}const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],u=d[0]-a[0],v=d[1]-a[1],w=d[2]-a[2],X=y*w-z*v,Y=z*u-x*w,Z=x*v-y*u,L=hypot(X,Y,Z)||1;this.need(4);[a,b,c,d].forEach((p,i)=>this.v(p[0],p[1],p[2],X/L,Y/L,Z/L,uv?uv[i*2]:0,uv?uv[i*2+1]:0,o));this.q()}
  /* коробка: центр, вісь (ux,uy), півширина, півглибина, низ, верх */
  box(cx,cy,ux,uy,a,b,z0,z1,top=1,bot=0,o=1){const vx=-uy,vy=ux,P=(s,t)=>[cx+ux*a*s+vx*b*t,cy+uy*a*s+vy*b*t],A=P(-1,-1),B=P(1,-1),C=P(1,1),E=P(-1,1);this.w(...A,...B,z0,z1,0,0,0,0,o);this.w(...B,...C,z0,z1,0,0,0,0,o);this.w(...C,...E,z0,z1,0,0,0,0,o);this.w(...E,...A,z0,z1,0,0,0,0,o);top&&this.f(...A,...B,...C,...E,z1,1);bot&&this.f(...A,...B,...C,...E,z0,-1,.6)}
  end(mat){if(!this.m)return null;const B=this.bb,X=(B[0]+B[3])/2,Z=(B[2]+B[5])/2,g=new T.BufferGeometry(),n=this.n,P=this.P.slice(0,n*3);for(let i=0;i<P.length;i+=3){P[i]-=X;P[i+2]-=Z}
    const ib=new T.InterleavedBuffer(this.F.slice(0,n*7),7),at=(k,s,o)=>g.setAttribute(k,new T.InterleavedBufferAttribute(ib,s,o));g.setAttribute('position',new T.BufferAttribute(P,3));at('aq',2,0);at('ak',2,2);at('ai',2,4);at('ab',1,6);g.setAttribute('normal',new T.BufferAttribute(this.N.slice(0,n*4),4,true));g.setAttribute('tc',new T.BufferAttribute(this.C.slice(0,n*4),4,true));g.setIndex(new T.BufferAttribute(n<65536?new Uint16Array(this.I.subarray(0,this.m)):this.I.slice(0,this.m),1));
    g.boundingBox=new T.Box3(new T.Vector3(B[0]-X,B[1],B[2]-Z),new T.Vector3(B[3]-X,B[4],B[5]-Z));g.boundingSphere=g.boundingBox.getBoundingSphere(new T.Sphere());const m=new T.Mesh(g,mat);m.position.set(X,0,Z);m.updateMatrix();m.castShadow=m.receiveShadow=true;m.customDepthMaterial=DEPTH;m.matrixAutoUpdate=false;return m}}
const DEPTH=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});DEPTH.defines={NO_RL:''};   // висота місця вже в точках будинку
const A_=new Mesh(),B_=new Mesh();

/* ---------- геометрія одного будинку ---------- */
const ring=(M,a,b,z,up,o)=>{for(let i=0,n=a.length;i<n;i++){const j=(i+1)%n;M.f(...a[i],...a[j],...b[j],...b[i],z,up,o)}};   // a — зовнішнє кільце, b — внутрішнє
const loop=(M,r,z0,z1,o0=1,o1=1)=>{for(let i=0,n=r.length;i<n;i++)M.w(...r[i],...r[(i+1)%n],z0,z1,0,0,0,0,o0,o1)};
const seg=(a,b,x,y)=>{const u=b[0]-a[0],v=b[1]-a[1],t=max(0,min(1,((x-a[0])*u+(y-a[1])*v)/(u*u+v*v||1)));return hypot(a[0]+u*t-x,a[1]+v*t-y)};
const room=(R,x,y,m)=>{if(!R.reduce((s,r)=>s!=pin(r,x,y),false))return false;for(const r of R)for(let i=0;i<r.length;i++)if(seg(r[i],r[(i+1)%r.length],x,y)<m)return false;return true};
function build(d,M,X,lod,small,G,at){                                       // M — тіло будинку, X — дрібні деталі
  const{b,k,z0,H,fh,fl,up,tc,R,runs,roof,sd}=d,det=!lod&&X,hi=!lod&&!small,id=b.id||0,sg=d.own?-1-sd:sd+1;M.aid=id;M.sd=sg;M.zb=RL.base(b);if(X){X.aid=id;X.sd=sg;X.zb=M.zb}const q=rnd((b.s*7.31)%1);
  /* стіни; lod 2 — без полів біля кутів, вікна трохи розтягнуті */
  const pa=roof?0:d.pa,far=lod>1,HP=pa&&fl<32?H+pa:H,vt=fl-.001+(HP-H)/fh,nf=HP>H?fl:0;
  for(const r of runs){M.col(tc);const u0=r.uid,E=r.E;M.dn=0;
    /* на крутому схилі з нижнього боку видно ще один-два поверхи, а не глуху стіну */
    if(RL.on&&!b.m&&k!='shed'){let hi=-1e9;for(const e of E)for(let j=0,n=max(1,ceil(e.L/8));j<=n;j++)hi=max(hi,RL.h(e.x+e.dx*e.L*j/n,e.y+e.dy*e.L*j/n)-M.zb);const n=min(4,floor((-hi-.25)/fh));if(n>0){M.dn=n*fh;const m=r.n/r.L;if(r.n)M.mode(r.code,up,r.gr,r.per,0,lod?r.bs:0,nf);else M.mode(4,up,up,1,0);for(let j=1;j<=n;j++){const f=max(min(1,fl-1),min(fl-1,j));let s=0;for(const e of E){const a=s*m;s+=e.L;M.w(e.x,e.y,e.x+e.dx*e.L,e.y+e.dy*e.L,-j*fh,(1-j)*fh,r.n?u0+a+.001:.001,r.n?u0+s*m-.001:min(.999,e.L/MU),f+.001,f+.999)}}}}
    if(!r.n){M.mode(4,up,up,1,0);for(const e of E)M.w(e.x,e.y,e.x+e.dx*e.L,e.y+e.dy*e.L,z0,HP,.001,min(.999,e.L/MU),.001,vt);continue}
    if(r.mg>.01&&!far){const e=E[0],a=r.mg,g=e.L-a,W=a/MU;M.mode(4,up,up,1,0);M.w(e.x,e.y,e.x+e.dx*a,e.y+e.dy*a,z0,HP,.999-W,.999,.001,vt);M.w(e.x+e.dx*g,e.y+e.dy*g,e.x+e.dx*e.L,e.y+e.dy*e.L,z0,HP,.001,W,.001,vt);M.mode(r.code,up,r.gr,r.per,0,lod?r.bs:0,nf);M.w(e.x+e.dx*a,e.y+e.dy*a,e.x+e.dx*g,e.y+e.dy*g,z0,HP,u0+.001,u0+r.n-.001,.001,vt)}
    else{const k=r.n/r.L;M.mode(r.code,up,r.gr,r.per,0,lod?r.bs:0,nf);let s=0;for(const e of E){const a=s*k;s+=e.L;M.w(e.x,e.y,e.x+e.dx*e.L,e.y+e.dy*e.L,z0,HP,u0+a+.001,u0+s*k-.001,.001,vt)}}}
  if(b.m)for(const f of d.flat?d.flat.f:[]){M.plain(CON);const p=d.flat.p;M.need(3);for(const i of[f[0],f[2],f[1]])M.v(p[i][0],p[i][1],z0,0,0,-1,0,0,.6);M.I[M.m++]=M.n-3;M.I[M.m++]=M.n-2;M.I[M.m++]=M.n-1}
  M.dn=0;/* цоколь: підлога рівна, а земля ні, тож стіна йде вниз, доки не сховається в схилі */
  if(RL.on&&!b.m)for(const r of R){const rin=offset(r,.04);for(let i=0;i<r.length;i++){const g=rin?rin[i]:r[i],p=g,e=rin?rin[(i+1)%r.length]:r[(i+1)%r.length],n=max(1,ceil(hypot(e[0]-p[0],e[1]-p[1])/14));let lo=0;for(let j=0;j<=n;j++)lo=min(lo,RL.h(p[0]+(e[0]-p[0])*j/n,p[1]+(e[1]-p[1])*j/n)-M.zb);M.plain(CON,0,.72);M.w(...p,...e,lo-.4,-.002,0,0,.5,.5);M.dn=0}}
  /* дах */
  if(roof){const{F,caps,sl,z,t}=roof,sn=sqrt(1+sl*sl),zz=p=>z+p[2]*sl;
    for(const{e,p}of F)if(e.w){M.col(d.rc).mode(0,d.lay,0,1,1);const nr=[-e.nx*sl/sn,-e.ny*sl/sn,1/sn];for(const g of p){const uv=[];for(const v of g)uv.push(((v[0]-e.x)*e.dx+(v[1]-e.y)*e.dy)/15.5,v[2]*sn/12);M.p4([g[0][0],g[0][1],zz(g[0])],[g[1][0],g[1][1],zz(g[1])],[g[2][0],g[2][1],zz(g[2])],[g[3][0],g[3][1],zz(g[3])],uv,1,nr)}
        const a=p[0][0],c=p[0][1];if(!lod||lod==1&&(d.own||k=='old'||k=='brick'||k=='public')){M.plain(d.cap,1);M.w(a[0],a[1],c[0],c[1],z-.17,z)}if(hi&&(d.lay!=SLAT||k!='shed')){M.plain(d.rc,0,d.lay==TILE?.72:.86);const st=(S,E,C)=>{const x=E[0]-S[0],y=E[1]-S[1],h=E[2]-S[2],L=hypot(x,y,h);if(L<.9)return;let u=nr[1]*h-nr[2]*y,v=nr[2]*x-nr[0]*h,w=nr[0]*y-nr[1]*x;const s=((C[0]-S[0])*u+(C[1]-S[1])*v+(C[2]-S[2])*w>0?1:-1),g=.15*s/L,a=nr[0]*.035,b=nr[1]*.035,c=nr[2]*.035,A=[S[0]+a,S[1]+b,S[2]+c],B=[E[0]+a,E[1]+b,E[2]+c],D=[B[0]+u*g,B[1]+v*g,B[2]+w*g],F=[A[0]+u*g,A[1]+v*g,A[2]+w*g],U=[0,0,0,0,0,0,0,0];s>0?M.p4(A,B,D,F,U,1,nr):M.p4(B,A,F,D,U,1,nr)};
          for(const g of p){const G4=g.map(v=>[v[0],v[1],zz(v)]),C=[0,1,2].map(i=>(G4[0][i]+G4[1][i]+G4[2][i]+G4[3][i])/4);if(g==p[p.length-1])st(G4[2],G4[3],C);st(G4[1],G4[2],C);st(G4[3],G4[0],C)}}
        if(hi){const o=roof.ov+.02;M.plain(CON,0,.8);M.f(a[0],a[1],c[0],c[1],c[0]+e.nx*o,c[1]+e.ny*o,a[0]+e.nx*o,a[1]+e.ny*o,z-.17,-1,.55)}}
      else{const r=runs[0],gw=runs.find(x=>x.h+':'+x.I[0]==e.k),o=gw&&gw.gw==1?0:.32,lift=gw&&gw.gw==1?.45:0;for(const g of p){const P=v=>[v[0]+e.nx*o,v[1]+e.ny*o,zz(v)-(lift?0:.05)];const[a,b2,c,f]=g.map(P);M.col(tc).mode(4,up,up,1,0);const uv=[a,b2,c,f].flatMap(v=>[.02+(((v[0]-e.x)*e.dx+(v[1]-e.y)*e.dy)/40)%.9,1.02+min(.9,(v[2]-z)/24)]);if(g[0][2]<.01){a[2]-=.35;b2[2]-=.35}M.p4(a,b2,c,f,uv);
            if(!lift){if(!lod)M.plain(d.cap);if(!lod)for(const[s,t2,q]of[[g[1],g[2],-1],[g[3],g[0],-1]])if(((t2[0]-s[0])*e.dx+(t2[1]-s[1])*e.dy)*q>.02)M.p4([s[0],s[1],zz(s)-.2],[t2[0],t2[1],zz(t2)-.2],[t2[0],t2[1],zz(t2)],[s[0],s[1],zz(s)])}
            else if(!lod){M.plain(BRC,0,.8);for(const[s,t2,q]of[[g[1],g[2],-1],[g[3],g[0],-1]])if(((t2[0]-s[0])*e.dx+(t2[1]-s[1])*e.dy)*q>.2){const w=.28,A=[s[0],s[1],zz(s)+lift],B=[t2[0],t2[1],zz(t2)+lift],i=v=>[v[0]+e.nx*w,v[1]+e.ny*w,v[2]],l=v=>[v[0],v[1],v[2]-lift-.1];M.p4(A,B,i(B),i(A));M.p4(i(A),i(B),l(i(B)),l(i(A)))}}}
          if(!lod&&k=='house'&&gw){const w=p[0][1],ww=hypot(p[0][1][0]-p[0][0][0],p[0][1][1]-p[0][0][1]),rise=t*sl;if(ww>4.4&&rise>1.7){const mx=(p[0][0][0]+w[0])/2+e.nx*(o-.03),my=(p[0][0][1]+w[1])/2+e.ny*(o-.03),h=min(1.25,rise*.55),z1=z+rise*.16;M.col(tc).mode(3,up,up,1,0);M.w(mx-e.dx*.6,my-e.dy*.6,mx+e.dx*.6,my+e.dy*.6,z1,z1+h,gw.uid+.305,gw.uid+.695,1.38,1.78)}}}
    if(caps.length){const out=caps.filter(r=>area(r)>0),hole=caps.filter(r=>area(r)<=0);for(const r of out){const c=tri([r,...hole.filter(h=>pin(r,h[0][0],h[0][1]))]);if(!c)continue;M.col(d.rc).mode(0,d.lay,0,1,1);M.need(c.p.length);const n=M.n;for(const p of c.p)M.v(p[0],p[1],z+t*sl,0,0,1,p[0]/15.5,p[1]/12,1);for(const f of c.f)tris(M,c.p,f,n)}}}
  else{const f=d.flat;if(f){M.col(d.rc).mode(0,BIT,0,1,1);M.need(f.p.length);const n=M.n,z=lod?H+pa:H;const m=d.ax,X=v=>v[0]*m[0]+v[1]*m[1],Y=v=>v[1]*m[0]-v[0]*m[1],X0=X(f.p[0])-b.s*40,Y0=Y(f.p[0]);for(const p of f.p){const x=X(p)-X0,y=Y(p)-Y0;M.v(p[0],p[1],z,0,0,1,(sd&1?x:y)/15.5,(sd&1?y:x)/12,1)}for(const t of f.f)tris(M,f.p,t,n)}
    if(HP==H&&pa){M.col(tc).mode(4,up,up,1,0);for(const r of R)for(let i=0;i<r.length;i++){const p=r[i],e=r[(i+1)%r.length];M.w(...p,...e,H,H+pa,.01,.99,fl+.01,fl+min(.9,pa/3))}}
    if(!lod||d.own||lod==1&&!small&&pa>.3)for(const r of R){const w=d.k=='shed'?.1:.32,o=offset(r,-.06),n=offset(r,w);M.plain(d.cap,1);ring(M,o,n,H+pa+.05,1);if(!lod){loop(M,o,H+pa-.06,H+pa+.05);hi&&ring(M,o,r,H+pa-.06,-1,.6);if(pa>.15){M.plain(CON,0,.85);for(let i=0,l=n.length;i<l;i++){const p=n[(i+1)%l],e=n[i];M.w(...p,...e,H,H+pa+.05,0,0,0,0,.7)}}}}}
  if(k=='shop'&&d.A>=600&&!roof){M.plain(d.sg,4,.8);for(const r of R){const o=offset(r,-.05);loop(M,o,H-.55,H+d.pa-(lod?0:.07));if(!lod)ring(M,o,r,H-.55,-1,.6)}}
  /* карниз */
  if(!lod&&(k=='old'||k=='brick'||k=='public')&&!b.m)for(const r of R){const c=k=='old'?tc:CON,st=k=='old'?small?[[.40,-.40,.04]]:[[.16,-.62,-.34],[.36,-.34,-.10],[.48,-.10,.04]]:[[.22,-.16,.02]];for(const[o,a,z]of st){const g=offset(r,-o);M.plain(c,0,1.);loop(M,g,H+a,H+z);hi&&ring(M,g,r,H+a,-1,.5);M.plain(MET,0,.9);ring(M,g,r,H+z,1)}}   /* згори карниз накритий бляхою: інакше кожен дах обведено білим */
  /* стояки балконів, під'їзди, кондиціонери */
  const lift=[];
  for(const r of runs){if(r.E.length>1&&r.L/r.E.length<MU*1.2||!r.n)continue;let s=r.mg+r.mw/2;
    for(let j=0;j<r.n;j++,s+=r.mw){const g=r.dig[j%r.per];let e=r.E[0],t=s;for(let i=0;i<r.E.length-1&&t>e.L;i++){t-=e.L;e=r.E[i+1]}const x=e.x+e.dx*t,y=e.y+e.dy*t,nx=-e.nx,ny=-e.ny,ux=e.dx,uy=e.dy,ix=r.uid+j;
      if(g==3&&(r.front||r==d.fr))lift.push([x,y,nx,ny,ux,uy,r]);if(lod)continue;
      if(g==2&&r.bs&&fl>1&&!(r.c0&&s<3)&&!(r.c1&&r.L-s<3)){const nb=r.near&&G?G.inside(x+nx*1.6,y+ny*1.6):null,lo=nb&&nb!=b?ceil((low(nb)-z0)/fh+.2):1;
        const bs=r.bs,w=bs==5?1.02:r.mw/2-.015,dp=bs==5?.85:bs==1?1.12:1.35,a=[x-ux*w,y-uy*w],c=[x+ux*w,y+uy*w],a1=[a[0]+nx*dp,a[1]+ny*dp],c1=[c[0]+nx*dp,c[1]+ny*dp],k0=bs==5?.17:0,k1=1-k0,sw=dp/MU;let pv=null;
        const my=at&&hypot(at.x-x,at.y-y)<5.2?at.floor-1:-1;for(let i=max(1,lo);i<fl;i++){const B=i==my?null:balk(bs,ix,i,sd),z=z0+i*fh,nb=i+1==my?null:balk(bs,ix,i+1,sd);if(!B){pv=null;continue}const[open,ly,co]=B;M.col(tc).mode(co,ly,ly,1,0);
          if(!open){M.w(...a1,...c1,z,z+fh,ix+.001,ix+.999,i+.001,i+.999);M.w(...a,...a1,z,z+fh,ix+.001,ix+sw,i+.001,i+.999,.75,.8);M.w(...c1,...c,z,z+fh,ix+1-sw,ix+.999,i+.001,i+.999,.75,.8);if(!pv||pv[0]){M.plain(CON);M.f(...a1,...c1,...c,...a,z,-1,.55)}if(i==fl-1||!nb||nb[0]){M.plain(CON);M.f(...a1,...c1,...c,...a,z+fh-.002,1)}}
          else{const h=.36,zt=z+h*3*(fh/3);M.w(...a1,...c1,z,zt,ix+k0+.001,ix+k1-.001,i+.001,i+h);M.w(...a,...a1,z,zt,ix+k0,ix+k0+sw,i+.001,i+h,.8);M.w(...c1,...c,z,zt,ix+k1-sw,ix+k1,i+.001,i+h,.8);
            const p=.07,ai=[a[0]+ux*p,a[1]+uy*p],ci=[c[0]-ux*p,c[1]-uy*p],a2=[ai[0]+nx*(dp-p),ai[1]+ny*(dp-p)],c2=[ci[0]+nx*(dp-p),ci[1]+ny*(dp-p)];M.plain(bs>3?DRK:CON,0,.8);M.w(...c2,...a2,z+.16,zt,0,0,0,0,.6);if(hi){M.w(...a2,...ai,z+.16,zt,0,0,0,0,.5,.8);M.w(...ci,...c2,z+.16,zt,0,0,0,0,.5,.8);M.plain(bs>3?DRK:CON2);M.f(...a1,...c1,...c2,...a2,zt,1);M.f(...a1,...a2,...ai,...a,zt,1);M.f(...c2,...c1,...c,...ci,zt,1)}
            M.plain(CON);M.f(...a1,...c1,...c,...a,z+.16,1,.55);if(!pv||pv[0])M.f(...a1,...c1,...c,...a,z,-1,.5);
            if(i==fl-1&&bs!=5){const Z=z+fh;M.plain(CON);M.w(...a1,...c1,Z-.16,Z);M.w(...a,...a1,Z-.16,Z);M.w(...c1,...c,Z-.16,Z);M.f(...a1,...c1,...c,...a,Z,1);M.f(...a1,...c1,...c,...a,Z-.16,-1,.5)}}
          pv=B}}
      if(g==3&&r==d.fr||g==3&&r.front&&k!='old'&&k!='house'){                       // вхід: ґанок, козирок, стінки або стовпчики, лампа
        const o=(m,l=0)=>[x+nx*m+ux*l,y+ny*m+uy*l];
        if(k=='panel'||k=='brick'||k=='new'){const sv=b.s*13%1,dp=k=='new'?1.9:1.5,z=z0+min(fh-.35,2.62);M.plain(k=='new'?DRK:CON);M.box(...o(dp/2),ux,uy,1.45,dp/2,z,z+.16,0,1);M.plain(d.cap);M.f(...o(dp,-1.45),...o(dp,1.45),...o(0,1.45),...o(0,-1.45),z+.16,1);M.plain(CON2);M.box(...o(dp/2),ux,uy,1.5,dp/2+.1,z0,z0+.16);
          if(k!='new'&&sv<.6){M.col(tc).mode(4,up,up,1,0);for(const l of[-1.33,1.33])M.box(...o(dp/2-.05,l),ux,uy,.09,dp/2-.05,z0,z,0)}else{M.plain(k=='new'?DRK:MET);for(const l of[-1.3,1.3])M.box(...o(dp-.15,l),ux,uy,.05,.05,z0,z,0)}M.plain(WHT,3);M.box(...o(.06),ux,uy,.16,.05,z-.16,z-.06,0,1)}
        else if(k=='public'){M.plain(CON);M.box(...o(1.5),ux,uy,3.4,1.5,z0+fh-.32,z0+fh-.05,0,1);M.plain(d.cap);M.f(...o(3,-3.4),...o(3,3.4),...o(0,3.4),...o(0,-3.4),z0+fh-.05,1);M.plain(WHT);for(const l of[-3.1,-1.05,1.05,3.1])M.box(...o(2.75,l),ux,uy,.13,.13,z0,z0+fh-.3,0);M.plain(CON2);M.box(...o(1.7),ux,uy,3.7,1.7,z0,z0+.15);M.box(...o(1.45),ux,uy,3.4,1.45,z0+.15,z0+.30)}
        else if(k=='house'){const z=z0+2.45;M.plain(CON2);M.box(...o(.75),ux,uy,.95,.75,z0,z0+.2);M.box(...o(1.65),ux,uy,.75,.17,z0,z0+.1);M.plain(WOOD);for(const l of[-.85,.85])M.box(...o(1.35,l),ux,uy,.055,.055,z0+.2,z,0);M.col(d.rc).mode(0,d.lay,0,1,1);const A1=[...o(1.65,-1.15),z],B1=[...o(1.65,1.15),z],C1=[...o(0,1.15),z+.62],D1=[...o(0,-1.15),z+.62];M.p4(A1,B1,C1,D1,[0,0,.15,0,.15,.14,0,.14]);M.plain(WOOD);M.p4([A1[0],A1[1],z-.1],[B1[0],B1[1],z-.1],B1,A1);M.p4([D1[0],D1[1],z],[A1[0],A1[1],z-.1],A1,D1);M.p4([B1[0],B1[1],z-.1],[C1[0],C1[1],z],C1,B1)}}
      if(det&&!small&&(g==0||g==1)){const p={panel:.13,brick:.12,new:.05,old:.05,public:.10}[k]||0;for(let i=1;i<fl;i++){const h=hs(ix,i,sd+21);if(h<p&&(j||r.mg>.45)){const z=z0+i*fh+.55+h*4,o=(m,l)=>[x+nx*m+ux*(l-r.mw/2),y+ny*m+uy*(l-r.mw/2)],K=ix;X.col(WHT).mode(3,17,17,1,0);X.w(...o(.34,-.42),...o(.34,.42),z,z+.6,K+.001,K+.35,.02,.31);X.plain(WHT,0,.85);X.w(...o(.06,-.42),...o(.34,-.42),z,z+.6);X.w(...o(.34,.42),...o(.06,.42),z,z+.6);X.f(...o(.34,-.42),...o(.34,.42),...o(.06,.42),...o(.06,-.42),z+.6,1)}
          else if(h>1-p*.28){const z=z0+i*fh+1.5,c=[x+nx*.45+ux*(r.mw/2-.15),y+ny*.45+uy*(r.mw/2-.15)],a=.6,v=[.25,-.9,.36],L=hypot(...v),n=v.map(t=>t/L),t1=[n[1],-n[0],0],tl=hypot(t1[0],t1[1]);t1[0]/=tl;t1[1]/=tl;const t2=[t1[1]*n[2],-t1[0]*n[2],t1[0]*n[1]-t1[1]*n[0]];if(nx*n[0]+ny*n[1]>.3){X.need(18);for(const sg of[1,-1]){X.plain(WHT,0,sg>0?.9:.5);const n0=X.n;X.v(c[0]-n[0]*.08,c[1]-n[1]*.08,z-n[2]*.08,n[0]*sg,n[1]*sg,n[2]*sg,0,0,.8);for(let m=0;m<8;m++){const w=m/4*Math.PI,p=.36*Math.cos(w),h2=.36*Math.sin(w);X.v(c[0]+t1[0]*p+t2[0]*h2,c[1]+t1[1]*p+t2[1]*h2,z+t2[2]*h2,n[0]*sg,n[1]*sg,n[2]*sg,0,0,1)}for(let m=0;m<8;m++){const i1=n0+1+m,i2=n0+1+(m+1)%8;X.I[X.m++]=n0;X.I[X.m++]=sg>0?i2:i1;X.I[X.m++]=sg>0?i1:i2}}}}}}
    }
    if(det&&!small&&r.E.length==1&&(k=='old'||k=='house'||k=='brick')&&r.L>5&&!r.party){const e=r.E[0];X.plain(k=='old'?MET:WHT,0,.8);X.box(e.x+e.dx*.35-e.nx*.09,e.y+e.dy*.35-e.ny*.09,e.dx,e.dy,.055,.055,z0+.2,H-.1,0)}
    /* вивіска-смуга над вітринами */
    if(!lod&&k=='shop'&&r.front&&r.E.length==1&&r.L>5){const e=r.E[0],h=min(.95,fh*.24),zt=z0+fh*(d.A<600?1:.98)-(d.A<600?.12:0),l=r.L-(r.L>9?1.2:.3),cx=e.x+e.dx*r.L/2-e.nx*.12,cy=e.y+e.dy*r.L/2-e.ny*.12;M.plain(d.sg,4);M.box(cx,cy,e.dx,e.dy,l/2,.12,zt-h,zt,1,1);
      const nl=5+floor(q()*4),lh=h*.5;let u=-nl*lh*.42;M.plain(d.sg[0]+d.sg[1]+d.sg[2]>1.2?DRK:WHT,4);for(let i=0;i<nl;i++){const w=lh*(.45+q()*.3),px=cx+e.dx*(u+w/2)-e.nx*.14,py=cy+e.dy*(u+w/2)-e.ny*.14;M.w(px-e.dx*w/2,py-e.dy*w/2,px+e.dx*w/2,py+e.dy*w/2,zt-h*.76,zt-h*.76+lh*(q()<.3?1.1:.95));u+=lh*.88}}
  }
  /* на даху */
  const main=d.fr?d.fr.E[0]:edges(R[0]).sort((a,c)=>c.L-a.L)[0],ux=main.dx,uy=main.dy;
  if(!roof&&!far&&(k=='panel'||k=='new'||k=='brick'||k=='public'&&fl>2||k=='old')&&d.A>120){const spots=[];const pr=k=='brick'||k=='old'?0:1;
    if(pr){for(const[x,y,nx,ny,tx,ty]of lift){const cx=x-nx*6,cy=y-ny*6;if(spots.length<6&&room(R,cx,cy,2.6)&&!spots.some(p=>hypot(p[0]-cx,p[1]-cy)<8))spots.push([cx,cy,tx,ty])}
      if(!spots.length){const c=[[d.cx,d.cy]];for(let i=0;i<8;i++)c.push([b.bb[0]+q()*(b.bb[2]-b.bb[0]),b.bb[1]+q()*(b.bb[3]-b.bb[1])]);const p=c.find(p=>room(R,...p,2.8));p&&spots.push([...p,ux,uy])}}
    for(const[x,y,tx,ty]of spots){const w=k=='new'?2.9:2.2,g=1.65,h=k=='new'?3.1:2.5,up2=fl>=6;M.col(tc,.92).mode(4,up,up,1,0);M.box(x,y,tx,ty,w,g,H,H+h,0);M.plain(d.cap);M.box(x,y,tx,ty,w+.18,g+.18,H+h,H+h+.14,1,1);if(up2&&k!='new'&&!small){M.col(tc,.85).mode(4,up,up,1,0);M.box(x-tx*.5,y-ty*.5,tx,ty,1.25,1.15,H+h+.14,H+h+1.4,0);M.plain(d.cap);M.box(x-tx*.5,y-ty*.5,tx,ty,1.4,1.3,H+h+1.4,H+h+1.5,1,1)}
      if(!lod){M.plain(DRK,0,1.6);const px=x+tx*w*.45+ty*(g+.02),py=y+ty*w*.45-tx*(g+.02);M.w(px-tx*.42,py-ty*.42,px+tx*.42,py+ty*.42,H+.1,H+2.05)}}
    if(det){let nv=0;const lim=small?3:14;for(const r of runs){if(!(r.L>9)||r.E.length>1||nv>=lim)continue;const e=r.E[0];for(let s=4+q()*2;s<r.L-3&&nv<lim;s+=6.2){const o=3.2+floor(q()*2)*1.1,x=e.x+e.dx*s+e.nx*o,y=e.y+e.dy*s+e.ny*o;if(!room(R,x,y,1.2)||spots.some(p=>hypot(p[0]-x,p[1]-y)<4))continue;nv++;const h=.8+q()*.6;X.plain(k=='brick'||k=='old'?BRC:CON,0,.95);X.box(x,y,e.dx,e.dy,.3+q()*.35,.26,H,H+h,0);X.plain(d.cap);X.box(x,y,e.dx,e.dy,.72,.38,H+h,H+h+.08,1,1)}}
      for(let i=0,n=1+floor(q()*3);i<n&&!small;i++){const x=b.bb[0]+q()*(b.bb[2]-b.bb[0]),y=b.bb[1]+q()*(b.bb[3]-b.bb[1]);if(!room(R,x,y,.8))continue;const h=2.4+q()*2.4,a=q()*3,tx=Math.cos(a),ty=Math.sin(a);X.plain(MET,0,.7);X.box(x,y,tx,ty,.03,.03,H,H+h,0);for(let m=0;m<3;m++)X.box(x,y,m==1?-ty:tx,m==1?tx:ty,.55-m*.12,.018,H+h-.25-m*.38,H+h-.215-m*.38,1)}
      if(fl>=9&&k!='brick'&&q()<.3&&spots[0]){const[x,y]=spots[0],z=H+2.6;X.plain(MET);X.box(x,y,ux,uy,.06,.06,z,z+4.2,0);X.plain(WHT);for(const a of[0,2.1,4.2])X.box(x+Math.cos(a)*.35,y+Math.sin(a)*.35,-Math.sin(a),Math.cos(a),.14,.07,z+2.4,z+4,1,1)}}}
  if(!roof&&!lod&&(k=='shop'||k=='shed'&&d.A>500||k=='public'&&fl<3)&&d.A>150){const n=min(small?3:12,2+floor(d.A/180)),ang=floor(q()*2);let c=0;for(let t=0;t<n*4&&c<n;t++){const x=b.bb[0]+q()*(b.bb[2]-b.bb[0]),y=b.bb[1]+q()*(b.bb[3]-b.bb[1]);if(!room(R,x,y,2.2))continue;c++;const w=.7+q()*1.1,g=.55+q()*.4,h=.8+q()*.8,z=H+.2;
        if(k!='shop'&&q()<.5){M.plain(CON);M.box(x,y,ux,uy,1.5,.85,H,H+.35,0);M.plain(DRK,2);M.f(x-ux*1.4+uy*.75,y-uy*1.4-ux*.75,x+ux*1.4+uy*.75,y+uy*1.4-ux*.75,x+ux*1.4-uy*.75,y+uy*1.4+ux*.75,x-ux*1.4-uy*.75,y-uy*1.4+ux*.75,H+.36,1);continue}
        M.col(WHT,.62).mode(3,17,17,1,0);for(const s of[1,-1]){const a=[x-s*ux*w+s*uy*g,y-s*uy*w-s*ux*g],e=[x+s*ux*w+s*uy*g,y+s*uy*w-s*ux*g];M.w(...a,...e,z,z+h,.501,.99,.05,.05+h/3)}M.plain(WHT,0,.52);{const P=(s,t)=>[x+ux*w*s-uy*g*t,y+uy*w*s+ux*g*t];M.w(...P(1,-1),...P(1,1),z,z+h);M.w(...P(-1,1),...P(-1,-1),z,z+h);M.f(...P(-1,-1),...P(1,-1),...P(1,1),...P(-1,1),z+h,1);M.plain(DRK);const P2=(s,t)=>[x+ux*g*.62*s-uy*g*.62*t,y+uy*g*.62*s+ux*g*.62*t];M.f(...P2(-1,-1),...P2(1,-1),...P2(1,1),...P2(-1,1),z+h+.02,1);M.plain(MET);M.box(x,y,ux,uy,w*.9,.06,H,z,0)}}}
  if(roof&&!lod){                                                       // димарі, мансардні вікна
    const at=(x,y)=>{for(const{e,p}of roof.F)if(e.w){const t=(x-e.x)*e.nx+(y-e.y)*e.ny;for(const g of p)if(pin(g,x,y))return{z:roof.z+t*roof.sl,e,t}}return null};
    const n=k=='house'?1+(q()<.35):k=='old'?small?1:2+min(4,floor(d.A/160)):k=='brick'?small?2:min(6,2+floor(d.A/150)):0;let c=0;for(let t=0;t<n*7&&c<n;t++){const x=b.bb[0]+q()*(b.bb[2]-b.bb[0]),y=b.bb[1]+q()*(b.bb[3]-b.bb[1]);if(!room(R,x,y,1))continue;const p=at(x,y);if(!p||p.t<roof.t*.5)continue;c++;const w=k=='house'?.3:.32+q()*.35,zt=max(p.z+.7,roof.z+roof.t*roof.sl+.45);M.plain(q()<.65?BRC:WHT,0,.9);M.box(x,y,p.e.dx,p.e.dy,w,.27,p.z-.6,zt,0);M.plain(d.cap);M.box(x,y,p.e.dx,p.e.dy,w+.07,.34,zt,zt+.09,1,1)}
    if((k=='house'||k=='old')&&roof.t>2.6)for(const{e,p}of roof.F){if(!e.w)continue;const L=hypot(p[0][1][0]-p[0][0][0],p[0][1][1]-p[0][0][1]);if(L<6.5||q()<(k=='house'?.45:.3))continue;const kind=k=='old'?q()<.5:q()<.4,st=k=='old'?6.2:4;for(let s=3+q();s<L-2.6;s+=st){const x0=p[0][0][0]+e.dx*s,y0=p[0][0][1]+e.dy*s,P=(l,t,h=0)=>[x0+e.dx*l+e.nx*t,y0+e.dy*l+e.ny*t,roof.z+t*roof.sl+h];const chk=at(x0+e.nx*2.5,y0+e.ny*2.5),c2=at(x0+e.dx*1.1+e.nx*2.5,y0+e.dy*1.1+e.ny*2.5),c3=at(x0-e.dx*1.1+e.nx*2.5,y0-e.dy*1.1+e.ny*2.5);if(!chk||chk.e!=e||!c2||c2.e!=e||!c3||c3.e!=e)continue;
        if(kind){const t0=.95,w=.75,zb=roof.z+t0*roof.sl-.05,ht=1.35,zt=zb+ht,t1=min(roof.t,t0+ht/roof.sl),zr=zt+.45,tr=min(roof.t+.3,t0+(ht+.45)/roof.sl),V=(l,t,z)=>[x0+e.dx*l+e.nx*t,y0+e.dy*l+e.ny*t,z];M.col(tc).mode(3,k=='old'?6:up,6,1,0);M.p4(V(-w,t0,zb),V(w,t0,zb),V(w,t0,zt),V(-w,t0,zt),[.27,1.36,.73,1.36,.73,1.8,.27,1.8]);M.col(tc).mode(4,k=='old'?6:up,6,1,0);const uv=[.1,1.1,.4,1.1,.4,1.5,.1,1.5];M.p4(V(-w,t0,zt),V(w,t0,zt),V(0,t0,zr),V(0,t0,zr),uv);M.plain(d.rc,0,.82);M.p4(V(-w,t0,zb),V(-w,t0,zt),V(-w,t1,zt),V(-w,t1,zt),uv);M.p4(V(w,t0,zb),V(w,t1,zt),V(w,t1,zt),V(w,t0,zt),uv);M.col(d.rc,.95).mode(0,d.lay,0,1,1);const o=.14,u=[0,0,.12,0,.12,.1,0,.1];M.p4(V(-w-o,t0-o,zt-.08),V(0,t0-o,zr+.03),V(0,tr,zr+.03),V(-w-o,t1,zt-.08),u);M.p4(V(0,t0-o,zr+.03),V(w+o,t0-o,zt-.08),V(w+o,t1,zt-.08),V(0,tr,zr+.03),u)}
        else{const w=.42,a=1.5,c=2.65;if(c>roof.t-.3)continue;M.plain(DRK,2);M.p4(P(-w,a,.07),P(w,a,.07),P(w,c,.07),P(-w,c,.07));hi&&M.plain(MET,0,.6);hi&&M.p4(P(-w-.09,a-.09,.045),P(w+.09,a-.09,.045),P(w+.09,c+.09,.045),P(-w-.09,c+.09,.045))}}}}
}
function tris(M,p,t,n){const[a,q,e]=t.map(i=>p[i]),c=(q[0]-a[0])*(e[1]-a[1])-(q[1]-a[1])*(e[0]-a[0])>0;M.I[M.m++]=n+t[0];M.I[M.m++]=n+t[c?1:2];M.I[M.m++]=n+t[c?2:1]}

/* ---------- шейдер ---------- */
const VERT=`#include <common>
attribute vec4 tc;attribute vec2 aq,ak,ai;attribute float ab;varying float vb;varying vec2 vq;varying vec3 wp;varying vec4 vc;flat varying vec2 vk,vi;flat varying vec3 vN;`,VB=`#include <begin_vertex>
vq=aq;vb=ab;vk=ak;vi=ai;vc=tc;wp=(modelMatrix*vec4(position,1.)).xyz;vN=normal;`;
const HEAD=`#include <common>
varying vec2 vq;varying float vb;varying vec3 wp;varying vec4 vc;flat varying vec2 vk,vi;flat varying vec3 vN;
uniform mediump sampler2DArray fac,msk;uniform highp sampler2D tab;uniform sampler2D nz;uniform float uNt,uLit,uSn,uOw,uHov,uSel;uniform vec3 uSk;
float hs(uint a,uint b,uint c){uint x=a*374761393u+b*668265263u+c*1274126177u;x=(x^(x>>13))*1274126177u;x^=x>>16;return float(x&65535u)/65536.;}
float hh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float nn(vec2 p){vec2 i=floor(p),f=p-i;return textureLod(nz,(i+f*f*(3.-2.*f)+.5)/256.,0.).r;}
float gG=0.,gSu=1.,gW=0.;vec3 gN,gEm=vec3(0.),gSl=vec3(0.),gV,gT;
/* вікна з однаковою рамою позичають одне в одного кімнату за склом: замість 3 варіантів штор виходить 6–18 */
const int ST[24]=int[24](2,3, 4,2, 2,3, 4,0, 2,2, 0,0, 2,3, 2,3, 3,2, 0,2, 5,0, 5,0);
const ivec2 WP[14]=ivec2[14](ivec2(0,0),ivec2(2,0),ivec2(6,0),ivec2(7,0),ivec2(1,1),ivec2(8,1), ivec2(0,1),ivec2(2,1),ivec2(6,1),ivec2(7,1), ivec2(1,0),ivec2(3,0), ivec2(10,0),ivec2(11,0));
const ivec2 WR[6]=ivec2[6](ivec2(0),ivec2(0),ivec2(0,6),ivec2(6,4),ivec2(10,2),ivec2(12,2));
const vec3 AC[6]=vec3[6](vec3(.27,.36,.39),vec3(.39,.43,.32),vec3(.53,.45,.33),vec3(.62,.60,.55),vec3(.30,.17,.11),vec3(.36,.46,.52));
const vec3 SG[6]=vec3[6](vec3(.05,.15,.08),vec3(.30,.045,.035),vec3(.04,.09,.20),vec3(.52,.30,.06),vec3(.06,.06,.065),vec3(.62,.58,.50));`;
const COL=`#include <color_fragment>
{int ik=int(vk.y+.5),up=ik&31,gr=(ik>>5)&31,per=(ik>>10)&15,md=(ik>>14)&3,bs=(ik>>16)&7,nf=(ik>>19)&31,code=int(vk.x+.5);uint sd=uint(abs(vi.y)-.5);
vec3 tint=vc.rgb*vc.rgb*.86,alb=tint,N0=normalize(vN);gN=N0;gV=normalize(wp-cameraPosition);gT=vec3(N0.z,0.,-N0.x);
vec2 dx=dFdx(vq),dy=dFdy(vq);float fw=max(length(dx),length(dy)),fm=min(length(dx),length(dy)),ao=vc.a,px=length(fwidth(wp)),big=nn(wp.xz*.11+(wp.y-vb)*.07);
float edge=0.,tex=1.;bool sill=false;
if(md==0){
 vec2 id=floor(vq),f=vq-id;int fl=int(id.y);uint ix=uint(int(id.x)),iy=uint(fl);int col=(code>>(3*int(mod(id.x,float(per))+.5)))&7;bool g=fl==0;if(nf>0&&fl>=nf){col=4;g=false;}if(g&&col==2&&up<6&&gr==up)col=1;int ly=g?gr:up;float h=hs(ix,iy,sd),row=g?(ly==22?floor(h*4.):0.):1.+floor(h*3.),dim=1.;
 if(bs>0&&col==2&&!g){bool op=bs==4;int bl=17,bc=bs-2;bool ex=true;
  if(bs==1){op=hs(ix,iy,sd+5u)<float(sd&7u)*.06;bl=16;bc=hs(ix,iy,sd+9u)<.45?int(hs(0u,0u,sd+9u)*5.):int(hs(ix,iy,sd+11u)*5.);}
  else if(bs==5){ex=fl<4&&hs(ix,iy,sd+5u)<.6&&f.x>.17&&f.x<.83;op=true;bc=4;}
  if(ex){if(!op||f.y<.36){ly=bl;col=bc;}else dim=.62;}}
 vec4 R=texelFetch(tab,ivec2(col+(g?5:0),ly),0),M=texelFetch(tab,ivec2(10,ly),0);
 float near=1.-smoothstep(.022,.075,fw);bool rev=false;
 if(R.z>0.&&near>0.&&f.x>R.x&&f.x<R.z&&f.y>R.y&&f.y<R.w){
  vec2 s=vec2(dot(gV,gT)/3.1,gV.y/3.)*M.a*near/max(-dot(gV,N0),.12),tt=vec2(abs(s.x)<1e-5?9.:(s.x>0.?R.z-f.x:R.x-f.x)/s.x,abs(s.y)<1e-5?9.:(s.y>0.?R.w-f.y:R.y-f.y)/s.y);float t=min(tt.x,tt.y);
  if(t<1.){rev=true;f+=s*t;gN=tt.x<tt.y?-sign(s.x)*gT:vec3(0.,-sign(s.y),0.);sill=gN.y>.5;}else{f+=s;t=1.;}
  #if NUM_DIR_LIGHTS>0
  vec3 L=inverseTransformDirection(directionalLights[0].direction,viewMatrix);float ln=dot(L,N0);if(ln>0.){vec2 e=f+vec2(dot(L,gT)/3.1,L.y/3.)*M.a*t/max(ln,.06);float a=.012;gSu=mix(1.,smoothstep(-a,a,e.x-R.x)*smoothstep(-a,a,R.z-e.x)*smoothstep(-a,a,R.w-e.y),near);}
  #endif
 }
 float q3=hs(ix,iy,sd+61u);if(q3<.5&&(col==0&&ly!=1&&ly!=3||(col==1||col==0)&&ly>15&&ly<18)){f.x=1.-f.x;dx.x=-dx.x;dy.x=-dy.x;}
 vec2 e=vec2(min(.48,.5*max(fm,1./192.))),c=(vec2(float(col),row)+clamp(f,e,1.-e))/vec2(5.,4.),kk=vec2(mix(1.,1.6,smoothstep(.02,.10,fw)))/vec2(5.,4.),gx=dx*kk,gy=dy*kk;   // здалеку трохи м'якше, щоб вікна не мерехтіли
 vec4 C=textureGrad(fac,vec3(c,float(ly)),gx,gy);vec2 m=textureGrad(msk,vec3(c,float(ly)),gx,gy).rg;
 if(up<4&&!g&&ly==up){float ph=hs(ix>>1u,iy,sd+77u);if(ph<float((sd>>3u)&7u)*.012)tint=mix(vec3(.62,.56,.44),vec3(.55,.60,.60),step(.5,fract(ph*997.)));}          // латки утеплення на стінах окремих квартир
 tint*=.93+.12*hs(ix/uint(per),0u,sd+3u);
 vec3 ac=ly==22||ly==12||ly==13?SG[int(hs(ix>>2u,0u,sd+41u)*6.)]:AC[int(hs(ly==16?ix:0u,ly==16?iy:0u,sd+43u)*6.)];if(ly>15&&ly<18)ac=mix(ac,vec3(.60,.59,.56),.45);
 alb=C.rgb;if(rev)alb=sill?vec3(.50):mix(tint,vec3(.55),.35);else{alb=mix(alb,C.rgb/M.rgb*tint,m.r);if(ly==22&&col==4&&hs(ix,iy,sd+45u)>.25)alb=mix(alb,M.rgb,m.g);else alb=mix(alb,C.rgb*ac*1.35,m.g);gG=C.a;}
 vec3 inn=C.rgb;
 #ifndef LITE
 if(gG>.02&&fw<.22&&ly<12&&col<2&&ST[ly*2+col]>1){ivec2 w=WR[ST[ly*2+col]],q=WP[w.x+min(w.y-1,int(hs(ix,iy,sd+67u)*float(w.y)))];if(q!=ivec2(ly,col)||g){vec4 R2=texelFetch(tab,ivec2(q.y,q.x),0);vec2 z=(R2.zw-R2.xy)/(R.zw-R.xy);
  vec4 C2=textureGrad(fac,vec3((vec2(float(q.y),1.+floor(hs(ix,iy,sd+71u)*3.))+R2.xy+(f-R.xy)*z)/vec2(5.,4.),float(q.x)),gx,gy);float k=smoothstep(.55,.95,C2.a);inn=mix(inn,C2.rgb,k);alb=mix(alb,C2.rgb,k*gG);}}
 #endif
 alb*=mix(1.,ly==22?.75:.22+.62*fract(q3*7.),gG*(1.-.5*smoothstep(.3,1.,fw)));
 alb*=dim;
 float st=.5;if(fw<.15){st=mix(nn(vec2(vq.x*7.,(wp.y-vb)*.22+h*3.)),.5,smoothstep(.05,.15,fw))*.6+mix(nn(vec2(vq.x*23.,(wp.y-vb)*.5)),.5,smoothstep(.012,.04,fw))*.4;alb*=mix(1.,.80+.36*st,1.-gG);}alb*=.90+.20*big;
 if(R.z>0.&&uSn>0.&&abs(f.y-R.y+.004)<.014&&f.x>R.x&&f.x<R.z)alb=mix(alb,vec3(.8),uSn*(1.-smoothstep(.03,.08,fw))*(1.-gG));
 ao*=mix(.58,1.,smoothstep(-.3,2.4,(wp.y-vb)));alb*=mix(vec3(.80,.77,.72),vec3(1.),smoothstep(.1,1.1+st,(wp.y-vb)));
 if(gG>.01)gW=hs(ix,iy,sd+51u)-.5;
 if(gG>.01&&uNt*uLit>0.){float q=hs(ix,iy,sd+31u),q2=hs(ix,iy,sd+37u),fr=ly==22?.72:ly>15?.15:ly>11?.16:col==3&&!g?.66:.36,on=mix(step(1.-fr,q),fr,smoothstep(.25,.8,fw));
  vec3 w=ly==22?vec3(1.,.72,.42):col==3&&ly<12?vec3(.9,.78,.52)*.55:q2<.05?vec3(.32,.50,1.)*.5:q2<.17?vec3(1.,.84,.60):mix(vec3(1.,.40,.11),vec3(1.,.62,.27),fract(q2*13.));
  gEm=gG*on*w*(inn*1.35+.07)*(.32+.85*fract(q2*29.));}
}else if(md==1){vec4 C=textureGrad(fac,vec3(vq,float(up)),dx,dy);vec3 M=texelFetch(tab,ivec2(10,up),0).rgb;tex=dot(C.rgb/M,vec3(.333));alb=C.rgb/M*tint;alb*=.80+.40*big;if(px<1.)alb*=mix(1.,.92+.16*nn(wp.xz*.9),1.-px);if(up==21){float n=nn(wp.xz*.19+7.);alb*=mix(.76,1.,smoothstep(.25,.42,n))*(1.+.07*(1.-smoothstep(.0,.03,abs(n-.44))));
  if(px<.6){vec2 g=vq*vec2(4.,3.),c=floor(g),f=(g-c)*vec2(3.875,4.);float h=hh(c+float(sd&255u)*.37);if(h<.2){float a=fract(h*173.),b=fract(h*917.);vec2 q=abs(f-vec2(1.9,2.)-(vec2(b,a)-.5)*1.5)-vec2(.28+a*.5,.25+b*.55);float e=max(q.x,q.y)+(nn(f*3.)-.5)*.05,w=max(px*1.3,.015);alb*=mix(1.,.84+.26*fract(h*53.),1.-smoothstep(-w,w,e));alb*=1.-.25*(1.-smoothstep(.0,.02+w,abs(e)))*(1.-smoothstep(.1,.6,px));}}}if((up==20||up==18)&&px<1.2)alb=mix(alb,vec3(.10,.12,.06),.45*smoothstep(.62,.85,nn(wp.xz*.35)*.6+nn(wp.xz*1.9)*.4));
}else{alb*=.95+.12*(big-.5);if(px<.4)alb*=.95+.10*nn(vec2(wp.x+wp.z,(wp.y-vb)+wp.x*.3)*2.1);if(code==1)edge=1.;if(code==2){gG=.9;alb=vec3(.035);}if(code==3)gEm=vec3(1.,.72,.40)*2.2;if(code==4)gEm=alb*.55;ao*=mix(.7,1.,smoothstep(-.2,1.5,(wp.y-vb)));}
if(uSn>0.&&gN.y>.4){float n=nn(wp.xz*.33)*.40+(px<1.2?mix(nn(wp.xz*1.3),.5,smoothstep(.3,1.2,px)):.5)*.30+(px<.35?mix(nn(wp.xz*4.7),.5,smoothstep(.08,.35,px)):.5)*.30,k=smoothstep(.45,.85,gN.y);float s=smoothstep(-.17,.17,uSn*1.06*k-.04-(n+(1.-tex)*.35)*mix(1.38,.98,smoothstep(.95,.995,gN.y)));alb=mix(alb,vec3(.76,.79,.83)*(.90+.18*big)*mix(1.,tex,.42),s*.96);gG*=1.-s;gEm*=1.-s;}
bool hv=abs(vi.x-uHov)<.5,sl=abs(vi.x-uSel)<.5;if(hv)alb=min(alb*vec3(1.30,1.13,.80)+vec3(.022,.014,.0),vec3(.92));if(sl){alb=min(pow(alb,vec3(1.12))*vec3(1.30,1.15,.84)+vec3(.012,.008,.0),vec3(.92));}
if(vi.y<0.)alb=min(alb*mix(vec3(1.),vec3(1.07,1.01,.92),uOw),vec3(.92));
gEm*=uNt*(1.8-.8*uNt)*uLit*1.45;if(edge>0.){float dk=mix(1.,.30,uNt);if(sl)gEm+=vec3(1.,.70,.26)*2.6*dk;if(vi.y<0.){gEm+=mix(vec3(1.,.40,.03)*.95,vec3(1.,.60,.17)*.36,uNt)*uOw;alb*=1.-.8*uOw*(1.-uNt);}}
diffuseColor.rgb=alb*ao;}`;
const NOR=`float faceDirection=gl_FrontFacing?1.:-1.;vec3 normal=normalize((viewMatrix*vec4(gN,0.)).xyz);vec3 nonPerturbedNormal=normal;`;
const OUT=`if(gG>.01){vec3 n=normalize(normalize(vN)+gT*gW*.045+vec3(0.,(fract(gW*17.)-.5)*.03,0.)),r=reflect(gV,n);float fr=min(1.,.13+1.35*pow(1.-max(-dot(gV,n),0.),5.)),k=smoothstep(-.06,.20,r.y+.05*gW);
vec3 e=mix(uSk*vec3(.20,.21,.18)+gSl*vec3(.022,.024,.018),uSk*mix(1.,.8,clamp(r.y,0.,1.)),k);outgoingLight=outgoingLight*(1.-gG*fr)+e*gG*fr;
#if NUM_DIR_LIGHTS>0
vec3 L=inverseTransformDirection(directionalLights[0].direction,viewMatrix);float a=max(dot(r,L),0.);outgoingLight+=gSl*gG*gSu*(pow(a,900.)*7.+pow(a,60.)*.05)*(.3+fr);
#endif
}
#include <opaque_fragment>`;

const nap=()=>new Promise(r=>{const c=new MessageChannel();c.port1.onmessage=()=>{c.port1.close();r()};c.port2.postMessage(0)});   // віддати потік сторінці між порціями
export class Houses{
  constructor({renderer,small=false,U={}}={}){this.r=renderer;this.small=small;const d=(k,v)=>U[k]||{value:v};this.U=U;
    const u=this.u={fac:{value:null},msk:{value:null},tab:{value:null},nz:{value:null},uNt:d('nt',0),uLit:d('lit',1),uSn:d('sn',0),uOw:d('own',0),uHov:d('hov',-1),uSel:d('sel',-1),uSk:d('sk',new T.Color('#9fc0dc'))};
    const m=this.mat=new T.MeshLambertMaterial({color:'#fff'});m.shadowSide=T.DoubleSide;m.name='houses';m.defines={NO_RL:''};
    m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader=s.vertexShader.replace('#include <common>',VERT).replace('#include <begin_vertex>',VB);
      let l=T.ShaderChunk.lights_fragment_begin,i=l.indexOf('NUM_DIR_LIGHTS'),j=l.indexOf('RE_Direct(',i);l=l.slice(0,j)+'directLight.color*=gSu;gSl+=directLight.color;\n\t\t'+l.slice(j);
      s.fragmentShader=s.fragmentShader.replace('#include <common>',(this.small?'#define LITE\n':'')+HEAD).replace('#include <color_fragment>',COL).replace('#include <normal_fragment_begin>',NOR).replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=gEm;').replace('#include <lights_fragment_begin>',l).replace('#include <opaque_fragment>',OUT)}}
  async load(){                                                         // атлас -> масив текстур, по шару за раз, щоб сторінка не завмирала
    if(this.done)return this;const S=this.small,sx=S?'s':'',im=async f=>createImageBitmap(await(await fetch('w/'+f)).blob());const[a,b]=await Promise.all([im(S?'fac5_s.webp':'fac5.webp'),im(S?'fac5_ms.webp':'fac5_m.webp')]);
    const W=a.width/4,H=a.height/5,w=W/2,h=H/2,cv=(x,y)=>{const c=new OffscreenCanvas(x,y),k=c.getContext('2d',{willReadFrequently:true});k.setTransform(1,0,0,-1,0,y);return k},K=cv(W,H),k=cv(w,h),A=new Uint8Array(W*H*4*NL),B=new Uint8Array(w*h*2*NL);
    for(let i=0;i<NL;i++){const s=i<18?i:i==22?19:18,X=s%4*W,Y=(s>>2)*H;if(s==18){const q=i-18,x=X+(q&1)*w,y=Y+(q<2?h:0);for(const m of[0,1])for(const n of[0,1])K.drawImage(a,x+.5,y+.5,w-1,h-1,m*w,n*h,w,h);const p=K.getImageData(0,0,W,H).data;for(let j=3;j<p.length;j+=4)p[j]=0;if(q==3){const c=p.slice(),z=round(H*.19);for(let y=0;y<H;y++){const s=((y+z)%H*W+w)*4;p.set(c.subarray(s,s+w*4),(y*W+w)*4)}}A.set(p,i*W*H*4)}
      else{K.drawImage(a,X,Y,W,H,0,0,W,H);const p=K.getImageData(0,0,W,H).data;K.drawImage(b,X,Y,W,H,0,0,W,H);const g=K.getImageData(0,0,W,H).data;for(let j=0;j<p.length;j+=4)p[j+3]=g[j]<10?0:g[j];A.set(p,i*W*H*4);k.drawImage(b,X,Y,W,H,0,0,w,h);const m=k.getImageData(0,0,w,h).data,o=i*w*h*2;for(let j=0,n=w*h;j<n;j++){B[o+j*2]=m[j*4+1];B[o+j*2+1]=m[j*4+2]}}
      await nap()}
    a.close();b.close();const mk=(d,x,y,f)=>{const t=new T.DataArrayTexture(d,x,y,NL);t.format=f;t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=S?2:f==T.RGFormat?4:8;t.needsUpdate=true;return t};
    const fa=mk(A,W,H,T.RGBAFormat);fa.colorSpace=T.SRGBColorSpace;const ms=mk(B,w,h,T.RGFormat);const t=new Float32Array(11*NL*4);for(let l=0;l<NL;l++){for(let c=0;c<40;c++)t[(l*11*4)+c]=RC[l*40+c]/1000;for(let c=0;c<3;c++)t[l*44+40+c]=MN[l*3+c];t[l*44+43]=DP[l]}
    const tb=new T.DataTexture(t,11,NL,T.RGBAFormat,T.FloatType);tb.needsUpdate=true;this.u.fac.value=fa;this.u.msk.value=ms;this.u.tab.value=tb;const R=rnd(.37),z=new T.DataTexture(new Uint8Array(65536).map(()=>R()*256),256,256,T.RedFormat);z.wrapS=z.wrapT=T.RepeatWrapping;z.minFilter=z.magFilter=T.LinearFilter;z.needsUpdate=true;this.u.nz.value=z;if(this.r){for(const x of[tb,z])this.r.initTexture(x);for(const x of[fa,ms]){for(let i=0;i<NL;i+=4){for(let j=i;j<min(NL,i+4);j++)x.addLayerUpdate(j);x.needsUpdate=true;this.r.initTexture(x);await nap()}x.image.data=null}}await this.warm();this.done=true;return this}
  async warm(){                                                         // прогнати збирач на вигаданих будинках, щоб перші справжні чанки не гальмували
    const K=[['panel',30,60,13],['new',52,24,22],['brick',19,48,12],['house',5,11,9],['shop',5,40,26],['public',11,44,16],['shed',5,7,4]];for(let t=0;t<14;t++){const L=K.map(([k,h,w,d],i)=>{const x=i*90,y=t*70,s=(i*.137+t*.071)%1,r=t%3==1?[[x,y],[x+w,y],[x+w,y+d],[x+d,y+d],[x+d,y+d*2.4],[x,y+d*2.4]]:[[x,y],[x+w,y],[x+w,y+d],[x,y+d]];return{r:[r],h,m:0,s,k,a:w*d,id:i,bb:[x,y,x+w,y+d*2.4]}});for(const lod of[0,1])this.dispose(this.chunk(L,{lod}));await nap()}}
  chunk(list,{lod=0,own=null,G=null,at=this.at}={}){const g=new T.Group(),N=G?net(G):null,M=A_.reset(),X=!lod?B_.reset():null;
    for(const b of list){if(!b||b.r[0].length<3)continue;const d=design(b,G,N,own===b);build(d,M,X,lod,this.small,G,own===b?at:null)}
    const m=M.end(this.mat);m&&g.add(m);const x=X&&X.end(this.mat);if(x){x.name='detail';g.add(x);g.userData.detail=x}g.userData.houses=list.length;return g}
  top(b){return height(b)}
  dispose(g){for(const o of g.children)o.geometry.dispose();g.clear();g.removeFromParent()}
}
