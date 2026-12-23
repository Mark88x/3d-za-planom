// Мережа вулиць і рух: сталий граф на весь завантажений район і мікромодель потоку (розгін і гальмування за IDM). Без three, тому перевіряється числами.
// Двоє не їдуть крізь одне одного з побудови: на перехрестя заїжджає лише той, хто дістав дозвіл, а дозвіл дають, коли його шлях ні з ким не перетинається й за перехрестям є місце.
// Кінці доріг, розрізані межею плитки, зшиваються; дорога, що тягнеться за край даних, це виїзд, а не глухий кут; у справжні глухі кути машини не звертають.
import {STREET,hash,rnd} from './trees.js';
const {min,max,abs,sin,cos,PI,floor,hypot,sqrt,atan2,round,tan,acos}=Math,cl=(x,a=0,b=1)=>max(a,min(b,x));
const key=p=>(round(p[0]*4)+131072)*262144+round(p[1]*4)+131072;

/* ---------- ланки й вузли з ліній, що сходяться спільними вершинами ---------- */
// items: {l,w,ow,…}; near(x,y) → елементи поруч; same(a,b) → чи можна злити дві ланки в одну
export function*weave(items,near,{tee=1.7,weld=1.7,same}={}){
  const use=new Map(),bump=(p,k=1)=>use.set(key(p),(use.get(key(p))||0)+k);let n=0;
  for(const r of items){let q=null;for(const p of r.l){const k=key(p);if(k!==q)use.set(k,(use.get(k)||0)+1);q=k}if(++n%400==0)yield}
  const out=(r,z)=>{const l=r.l,a=z?l[l.length-1]:l[0],b=z?l[l.length-2]:l[1],d=hypot(a[0]-b[0],a[1]-b[1])||1;return[a,(a[0]-b[0])/d,(a[1]-b[1])/d]},setEnd=(r,z,q)=>{if(!r.own){r.l=r.l.slice();r.own=1}r.l[z?r.l.length-1:0]=q};
  // плитка обрізає лінію з запасом ~0,8 м: два кінці, що дивляться назустріч, стають одним
  const gr=new Map(),D=[];for(const r of items)for(const z of[0,1]){const[a,x,y]=out(r,z);if(use.get(key(a))>1)continue;const d={r,z,a,x,y};D.push(d);const k=floor(a[0]/4)*65536+floor(a[1]/4);(gr.get(k)||gr.set(k,[]).get(k)).push(d)}yield;
  for(const d of D){if(d.ok)continue;let B=null,b=weld;const i=floor(d.a[0]/4),j=floor(d.a[1]/4);for(let u=-1;u<2;u++)for(let v=-1;v<2;v++)for(const q of gr.get((i+u)*65536+j+v)||[]){if(q==d||q.ok||q.r==d.r||d.x*q.x+d.y*q.y>-.5||abs(q.r.w-d.r.w)>3)continue;const h=hypot(q.a[0]-d.a[0],q.a[1]-d.a[1]);if(h<b){b=h;B=q}}
    if(B){const m=[(d.a[0]+B.a[0])/2,(d.a[1]+B.a[1])/2];setEnd(d.r,d.z,m);setEnd(B.r,B.z,m);d.ok=B.ok=1;use.set(key(m),2)}}yield;
  // бічна вулиця впирається в головну не у вершині: ставимо вершину там
  const ins=new Map();n=0;for(const d of D){if(++n%60==0)yield;if(d.ok)continue;const[x,y]=d.a;let B=null,b=tee;for(const o of near(x,y)){if(o==d.r||(o.ly||0)!=(d.r.ly||0))continue;const l=o.l;for(let i=1;i<l.length;i++){const p=l[i-1],q=l[i],X=q[0]-p[0],Y=q[1]-p[1],t=((x-p[0])*X+(y-p[1])*Y)/(X*X+Y*Y||1);if(t<0||t>1)continue;const h=hypot(p[0]+X*t-x,p[1]+Y*t-y);if(h<b){b=h;B=[o,i-1+t,[p[0]+X*t,p[1]+Y*t]]}}}
    if(!B)continue;const[o,at,q]=B,k=key(q);setEnd(d.r,d.z,q);d.ok=1;if((use.get(k)||0)<2&&!o.l.some(p=>key(p)==k)){(ins.get(o)||ins.set(o,[]).get(o)).push([at,q])}use.set(k,max(2,(use.get(k)||0)+1))}yield;
  n=0;for(const r of items){if(!r.bb)continue;for(const o of near(0,0,r.bb)){if(o.i<=r.i||(o.ly||0)!=(r.ly||0)||o.bb[0]>r.bb[2]||o.bb[2]<r.bb[0]||o.bb[1]>r.bb[3]||o.bb[3]<r.bb[1])continue;const l=r.l,m=o.l;for(let i=1;i<l.length;i++){const a=l[i-1],b=l[i],x0=min(a[0],b[0]),x1=max(a[0],b[0]),y0=min(a[1],b[1]),y1=max(a[1],b[1]);if(x0>o.bb[2]||x1<o.bb[0]||y0>o.bb[3]||y1<o.bb[1])continue;for(let j=1;j<m.length;j++){const c=m[j-1],d=m[j];if(max(c[0],d[0])<x0||min(c[0],d[0])>x1||max(c[1],d[1])<y0||min(c[1],d[1])>y1)continue;const X=b[0]-a[0],Y=b[1]-a[1],U=d[0]-c[0],V=d[1]-c[1],D=X*V-Y*U;if(abs(D)<1e-6)continue;const t=((c[0]-a[0])*V-(c[1]-a[1])*U)/D,w=((c[0]-a[0])*Y-(c[1]-a[1])*X)/D;if(t<=0||t>=1||w<=0||w>=1)continue;
        const p=[a[0]+X*t,a[1]+Y*t],q=[a,b,c,d].find(v=>hypot(v[0]-p[0],v[1]-p[1])<1.2&&use.get(key(v))>1);if(q)continue;const k=key(p);(ins.get(r)||ins.set(r,[]).get(r)).push([i-1+t,p]);(ins.get(o)||ins.set(o,[]).get(o)).push([j-1+w,p]);use.set(k,4)}}}if(++n%50==0)yield}yield;
  const nd=new Map(),NO=[],LK=[],node=p=>{const k=key(p);let v=nd.get(k);if(!v)nd.set(k,v={x:p[0],y:p[1],k:[],up:null}),NO.push(v);while(v.up)v=v.up;return v};n=0;
  for(const r of items){let l=r.l;const a=ins.get(r);if(a){l=l.slice();a.sort((x,y)=>y[0]-x[0]);for(const[i,q]of a)l.splice(floor(i)+1,0,q)}let s=0;
    for(let i=1;i<l.length;i++)if(i==l.length-1||use.get(key(l[i]))>1){const q=l.slice(s,i+1);s=i;let L=0;for(let j=1;j<q.length;j++)L+=hypot(q[j][0]-q[j-1][0],q[j][1]-q[j-1][1]);let A=node(q[0]),B=node(q[q.length-1]);if(A==B&&L<9)continue;
      if(L<1.3){B.up=A;for(const k of B.k){if(k.a==B)k.a=A;if(k.b==B)k.b=A}A.k.push(...B.k);B.k=[];continue}
      const k={a:A,b:B,p:q,w:r.w,ow:r.ow||0,c:r.c,n:r.n,ly:r.ly||0,br:r.br=='bridge',ra:r.r||r,rb:r.r||r,L};A.k.push(k);B.k.push(k);LK.push(k)}if(++n%150==0)yield}
  // проміжні вузли однакової вулиці зливаємо, щоб машина їхала одним плавним шляхом
  if(same)for(const v of NO){if(v.up||v.k.length!=2||v.k[0]==v.k[1])continue;const[a,b]=v.k;if(!same(a,b))continue;if(a.ow){if(!(a.b==v&&b.a==v||b.b==v&&a.a==v))continue}const f=a.b==v?a:b.b==v?b:null,rev=k=>{k.p=k.p.slice().reverse();[k.a,k.b]=[k.b,k.a];[k.ra,k.rb]=[k.rb,k.ra]};let g,h;if(a.ow){g=f;h=f==a?b:a}else{g=a;h=b;if(g.b!=v)rev(g);if(h.a!=v)rev(h)}
    g.p=[...g.p,...h.p.slice(1)];g.b=h.b;g.rb=h.rb;g.L+=h.L;g.br=g.br&&h.br;h.gone=1;v.k=[];const i=h.b.k.indexOf(h);h.b.k[i]=g;if(!g.n)g.n=h.n;if(++n%200==0)yield}
  return{nodes:NO.filter(v=>!v.up&&v.k.length),links:LK.filter(k=>!k.gone)}}

/* ---------- лінія зі сталим зсувом убік: права сторона руху додатна ---------- */
export class Way{
  constructor(p){const n=p.length;this.n=n;this.X=new Float64Array(n);this.Y=new Float64Array(n);this.M=new Float64Array(n);this.N=new Float64Array(n);this.c=new Float64Array(n);let L=0;for(let i=0;i<n;i++){this.X[i]=p[i][0];this.Y[i]=p[i][1];if(i)L+=hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);this.c[i]=L}this.L=L;
    for(let i=0;i<n;i++){const a=max(0,i-1),b=min(n-1,i+1);let x1=this.X[i]-this.X[a],y1=this.Y[i]-this.Y[a],x2=this.X[b]-this.X[i],y2=this.Y[b]-this.Y[i],l1=hypot(x1,y1),l2=hypot(x2,y2);if(!l1){x1=x2;y1=y2;l1=l2}if(!l2){x2=x1;y2=y1;l2=l1}l1=l1||1;l2=l2||1;x1/=l1;y1/=l1;x2/=l2;y2/=l2;const k=max(.35,1+x1*x2+y1*y2);this.M[i]=(y1+y2)/k;this.N[i]=-(x1+x2)/k}}
  at(s,o,r,h=1){const c=this.c,n=this.n;let i=h;if(i>=n||i<1||c[i-1]>s)i=1;while(i<n-1&&c[i]<s)i++;const j=i-1,d=c[i]-c[j]||1,t=(s-c[j])/d,X=this.X,Y=this.Y,M=this.M,N=this.N,ax=X[j]+M[j]*o,ay=Y[j]+N[j]*o,bx=X[i]+M[i]*o,by=Y[i]+N[i]*o;r[0]=ax+(bx-ax)*t;r[1]=ay+(by-ay)*t;const dx=X[i]-X[j],dy=Y[i]-Y[j];r[2]=dx/d;r[3]=dy/d;r[4]=i;return r}
  near(x,y,r=[1e9,0]){let D=1e18,S=0;const X=this.X,Y=this.Y;for(let i=1;i<this.n;i++){const u=X[i]-X[i-1],v=Y[i]-Y[i-1],q=u*u+v*v||1,t=cl(((x-X[i-1])*u+(y-Y[i-1])*v)/q),d=(x-X[i-1]-u*t)**2+(y-Y[i-1]-v*t)**2;if(d<D){D=d;S=this.c[i-1]+sqrt(q)*t}}r[0]=sqrt(D);r[1]=S;return r}
  // де й наскільки пригальмовувати на вигинах
  bends(al){if(this.vk)return this;const n=this.n,a=[0,0,0,0,1],b=[0,0,0,0,1],v=this.vk=new Float64Array(n).fill(99);const an=(p,q)=>abs(atan2(p[2]*q[3]-p[3]*q[2],p[2]*q[2]+p[3]*q[3])),m=[0,0,0,0,1];for(let i=1;i<n-1;i++){const s=this.c[i];this.at(max(0,s-2.6),0,a);this.at(min(this.L,s+2.6),0,b);this.at(max(0,s-.05),0,m);const t=max(an(a,b),1.7*max(an(a,m),an(m,b)));if(t>.04)v[i]=max(2.4,sqrt(al*5.2/t))}return this}
}
export const soft=(l,w)=>{                                              // закруглити злами так само, як їх малює земля
  const P=[l[0]];for(let i=1;i<l.length-1;i++){const a=l[i-1],q=l[i],d=l[i+1],A=hypot(q[0]-a[0],q[1]-a[1])||1,B=hypot(d[0]-q[0],d[1]-q[1])||1,ax=(q[0]-a[0])/A,ay=(q[1]-a[1])/A,bx=(d[0]-q[0])/B,by=(d[1]-q[1])/B,t=acos(cl(ax*bx+ay*by,-1,1));if(t<.012){P.push(q);continue}
    const D=t<.1?min(A*.45,B*.45,7):min(A*.48,B*.48,max(w*1.1,2.5)*tan(t/2)+1.2),n=t>.7?6:t<.1?2:4;for(let j=0;j<=n;j++){const s=j/n,x=(1-s)*(1-s),y=2*s*(1-s),z=s*s;P.push([x*(q[0]-ax*D)+y*q[0]+z*(q[0]+bx*D),x*(q[1]-ay*D)+y*q[1]+z*(q[1]+by*D)])}}
  P.push(l[l.length-1]);return P.filter((p,i)=>!i||hypot(p[0]-P[i-1][0],p[1]-P[i-1][1])>.05)};

/* ---------- вулиці ---------- */
export const nameH=r=>r.n?[...r.n].reduce((s,c)=>s*31+c.charCodeAt(0)|0,7):floor(r.l[0][0])*7+floor(r.l[0][1]);
// тиха вулиця: машини стоять уздовж бордюру, а розминутись уже ніде, тому рухомих туди не пускаємо; рішення одне на всю вулицю
export const quiet=r=>r.c=='minor'&&!r.ow&&hash(nameH(r),3,17)<.42;
export const drives=r=>STREET(r)&&r.br!='tunnel'&&r.w>5.5&&r.w<16&&r.l.length>1&&!r.ford&&r.ac!='no';
const lanes=k=>{const w=k.w;if(k.ow)return w>8.4?[-w/3,0,w/3]:w>7?[-w/4,w/4]:k.c=='minor'?[-.95]:[.3];return w>=10?[w*.13,w*.37]:[w*.25]};   // так само, як земля наносить розмітку
const SPD={motorway:17,trunk:16,primary:13.4,secondary:13.2,tertiary:11.4,minor:8.2},FLOW={motorway:1.2,trunk:1.2,primary:1,secondary:1,tertiary:.62,minor:.16};

export class Graph{                                                     // один на весь завантажений район; порціями
  constructor(G){this.G=G;this.nodes=[];this.links=[];this.E=[]}
  *build(N){const G=this.G,W=[],set=new Map();for(const r of G.roads)if(drives(r)&&!quiet(r)){const q={r,i:W.length,l:r.l,w:r.w,ow:r.ow||0,c:r.c,n:r.n,ly:r.ly,br:r.br,bb:N.rb[N.ix.get(r)]};W.push(q);set.set(r,q)}yield;
    const near=(x,y,b)=>{const o=[];for(const r of N.roads(b||[x-2,y-2,x+2,y+2],0)){const q=set.get(r);if(q)o.push(q)}return o};
    const{nodes,links}=yield*weave(W,near,{same:(a,b)=>abs(a.w-b.w)<.1&&!!a.ow==!!b.ow&&a.ly==b.ly});yield;
    this.nodes=nodes;this.links=links;let n=0;const edge=[];
    for(const k of links){k.g=new Way(soft(k.p,k.w));k.L=k.g.L;const mk=(g,a,b,f)=>{const e={k,g,a,b,f,L:g.L,ln:lanes(k),v:SPD[k.c]||8,ca:0,cb:0,Q:[],id:edge.length,mv:null};for(const _ of e.ln)e.Q.push([]);a.O.push(e);b.I.push(e);edge.push(e);return e};for(const v of[k.a,k.b]){v.I??=[];v.O??=[]}k.e=[mk(k.g,k.a,k.b,1)];if(!k.ow){const g=new Way(soft(k.p,k.w).reverse());k.e.push(mk(g,k.b,k.a,-1))}if(++n%120==0)yield}
    this.E=edge;yield;
    // край даних: виїзд. Плитка z14; вузол з одним кінцем рівно на межі плитки означає, що далі просто ще не завантажено
    const N4=16384,edgeOf=v=>{const x=(G.wx+v.x/G.C)*N4,y=(G.wy-v.y/G.C)*N4;return abs(x-round(x))<.0012||abs(y-round(y))<.0012};for(const v of nodes){v.exit=v.k.length==1&&edgeOf(v)}
    for(const e of edge)e.dead=false;let ch=1;for(let i=0;i<60&&ch;i++){ch=0;for(const e of edge)if(!e.dead&&!e.b.exit&&!e.b.O.some(o=>o.k!=e.k&&!o.dead)){e.dead=true;ch++}if(i%6==5)yield}
    yield*this.signals();yield*this.under(N);return this}
  *under(N){const B=[];for(const r of this.G.roads)if(r.br=='bridge'&&r.c!='path'&&r.c!='track'&&r.w>3)B.push(r);let n=0;for(const r of B){const h=r.c=='rail'||r.c=='transit'?3:r.w/2+(r.w>5?2.2:.9);for(let i=1;i<r.l.length;i++){const a=r.l[i-1],b=r.l[i],X=b[0]-a[0],Y=b[1]-a[1],L=hypot(X,Y);if(L<.5)continue;for(const k of this.links){if((k.ly||0)>=(r.ly||0)&&!(k.ly==r.ly&&!k.br))continue;if(max(k.a.x,k.b.x)+k.L<min(a[0],b[0])||min(k.a.x,k.b.x)-k.L>max(a[0],b[0]))continue;const g=k.g;for(let j=1;j<g.n;j++){const x=g.X[j-1],y=g.Y[j-1],U=g.X[j]-x,V=g.Y[j]-y,D=X*V-Y*U;if(abs(D)<1e-6)continue;const t=((x-a[0])*V-(y-a[1])*U)/D,w=((x-a[0])*Y-(y-a[1])*X)/D;if(t<-.02||t>1.02||w<0||w>1)continue;const s=g.c[j-1]+hypot(U,V)*w,q={x:x+U*w,y:y+V*w,nx:-Y/L,ny:X/L,h,s};if(k.un?.some(u=>abs(u.s-s)<2))continue;(k.un??=[]).push(q)}}}if(++n%4==0)yield}for(const k of this.links)if(k.un)for(const e of k.e)e.un=k.un.map(q=>({...q,s:e.f>0?q.s:k.L-q.s}))}

  /* великі перехрестя мають світлофор; два вузли двосмугової вулиці працюють як одне перехрестя */
  *signals(){const big=v=>{if(v.k.length<3)return null;const D=v.k.map(k=>{const g=k.e[0].g,a=k.a==v,r=[0,0,0,0];g.at(a?min(8,g.L*.4):max(g.L-8,g.L*.6),0,r);const d=hypot(r[0]-v.x,r[1]-v.y)||1;return{k,x:(r[0]-v.x)/d,y:(r[1]-v.y)/d}}),m=D.reduce((a,b)=>b.k.w>a.k.w?b:a);if(m.k.w<8&&!(m.k.ow&&m.k.w>7))return null;const cr=D.filter(d=>abs(d.x*m.x+d.y*m.y)<.75&&(d.k.w>=7.9||d.k.ow&&d.k.w>5.7));return cr.length?[m.x,m.y,m.k.w]:null};
    const S=[];for(const v of this.nodes){const b=big(v);if(b){v.sg={ax:b[0],ay:b[1],w:b[2],v:[v]};S.push(v)}}yield;
    for(const v of S)for(const k of v.k){const u=k.a==v?k.b:k.a;if(k.L>34||!u.sg||u.sg==v.sg)continue;const A=v.sg.w>=u.sg.w?v.sg:u.sg,B=A==v.sg?u.sg:v.sg;for(const q of B.v){q.sg=A;A.v.push(q)}}
    for(const v of S){v.sg.ph??=hash(v.sg.v[0].x,v.sg.v[0].y,5)*44}this.sgn=S}
  // 0 червоне, 1 жовте, 2 зелене
  light(e,t){const s=e.b.sg;if(!s||e.a.sg==s)return 2;if(e.gA===undefined){const r=[0,0,0,0];e.g.at(e.L-1,0,r);e.gA=abs(r[2]*s.ax+r[3]*s.ay)>.7?0:1}const p=(t+s.ph)%44;return e.gA?(p<22?0:p<36?2:p<39?1:0):(p<19?2:p<22?1:p>=42.5?0:0)}

  /* ---------- перехрестя: межі, проїзди, перетини ---------- */
  arms(v){if(v.A)return v.A;const T=[0,0,0,0,1],dir=(e,z)=>{e.g.at(z?max(0,e.L-3):min(3,e.L),0,T);return[z?-T[2]:T[2],z?-T[3]:T[3]]};v.A=[];for(const e of v.I){e.dz=dir(e,1);v.A.push([e,1,e.dz])}for(const o of v.O){o.da=dir(o,0);v.A.push([o,0,o.da])}return v.A}   // напрями від вузла назовні
  need(e,z){const v=z?e.b:e.a,A=this.arms(v),T=[0,0,0,0,1],U=[0,0,0,0,1];if(v.exit)return 0;if(v.k.length<3)return v.I.some(f=>v.O.some(o=>o.k!=f.k&&o.ln.length!=f.ln.length))?15:2.5;const d=z?e.dz:e.da,r0=e.k.a==v?e.k.ra:e.k.rb;let w=0;
    for(const[f,,q]of A){if(f.k==e.k)continue;const r1=f.k.a==v?f.k.ra:f.k.rb;if(r1!=r0||abs(d[0]*q[0]+d[1]*q[1])<.8)w=max(w,f.k.w)}
    let D=w/2+(e.k.w>=8?4.5:2.5)-.6;   // передній бампер трохи не доходить до намальованої стоп-лінії
    const free=D=>{for(const o1 of e.ln){e.g.at(z?e.L-D:D,o1,T);for(const[f,y]of A){if(f.k==e.k)continue;for(const o2 of f.ln)for(let s=0;s<=min(54,f.L);s+=2){f.g.at(y?f.L-s:s,o2,U);if((U[0]-T[0])**2+(U[1]-T[1])**2<6.9)return false}}}return true};
    while(D<52&&D<e.L*.86&&!free(D))D+=1.5;return min(D,e.L*.86)}   // гостре злиття: смуги ще довго накладаються, тож межа перехрестя далі
  ends(e){if(e.cl)return;e.cl=1;let a=this.need(e,0),b=this.need(e,1);const k=(e.L*.9)/(a+b||1);if(k<1){a*=k;b*=k}e.ca=a;e.cb=b}
  junction(v){if(v.J)return v.J;const J=v.J={v,H:[],M:[]},I=v.I,O=v.O;this.arms(v);for(const e of I)this.ends(e);for(const o of O)this.ends(o);
    // хто головний
    const wm=max(...v.k.map(k=>k.w)),mn=new Set(v.k.filter(k=>k.w>wm-.1));if(mn.size>2||mn.size==1){const A=v.k.map(k=>{const e=k.e[0],d=e.a==v?e.da:e.dz;return[k,d]});let B=null,b=-.6;for(const p of A)for(const q of A)if(p!=q&&(mn.has(p[0])||mn.has(q[0]))){const c=p[1][0]*q[1][0]+p[1][1]*q[1][1]-(p[0].w+q[0].w)*.01;if(c<b){b=c;B=[p[0],q[0]]}}if(B){mn.clear();mn.add(B[0]);mn.add(B[1])}}
    for(const e of I){const n=e.ln.length,d=[-e.dz[0],-e.dz[1]],A=[];e.mv=e.ln.map(()=>[]);for(const o of O){if(o.k==e.k)continue;A.push({o,c:d[0]*o.da[0]+d[1]*o.da[1],x:d[0]*o.da[1]-d[1]*o.da[0]})}
      if(!A.length){const o=O.find(o=>o.k==e.k);if(o&&!v.exit)this.move(J,e,0,o,0,'U',4);continue}
      const st=A.filter(a=>a.c>.5).sort((a,b)=>b.c-a.c)[0];for(const a of A){a.t=a==st?'S':a.x>0?'L':'R'}
      const m=mn.has(e.k),R=t=>m?(t=='L'?1:0):t=='R'?2:t=='S'?3:4;
      for(const a of A){const k=a.o.ln.length,add=(i,j)=>{if(!e.mv[i].some(q=>q.o==a.o))this.move(J,e,i,a.o,j,a.t,R(a.t))};if(a.t=='S'){for(let i=0;i<n;i++)add(i,k==1?0:n==1?(k>1&&A.some(q=>q.t=='R')?k-1:k-1):min(i,k-1))}else if(a.t=='R')add(n-1,k-1);else add(0,0)}
      for(let i=0;i<n;i++)if(!e.mv[i].length)for(const a of A)this.move(J,e,i,a.o,min(i,a.o.ln.length-1),a.t,R(a.t))}
    return J}
  move(J,e,i,o,j,t,rk){const P=[0,0,0,0,1],Q=[0,0,0,0,1];e.g.at(e.L-e.cb,e.ln[i],P);o.g.at(o.ca,o.ln[j],Q);const p=[],D=hypot(Q[0]-P[0],Q[1]-P[1]),cr=P[2]*Q[3]-P[3]*Q[2],ct=P[2]*Q[2]+P[3]*Q[3];
    let u=0,w=0;if(abs(cr)>.12){u=((Q[0]-P[0])*Q[3]-(Q[1]-P[1])*Q[2])/cr;w=((Q[0]-P[0])*P[3]-(Q[1]-P[1])*P[2])/cr;w=-w}   // P + u·d1 = Q − w·d2
    const bz=(a,b,c,d,n)=>{for(let k=p.length?1:0;k<=n;k++){const t=k/n,z=1-t,A=z*z*z,B=3*z*z*t,C=3*z*t*t,E=t*t*t;p.push([A*a[0]+B*b[0]+C*c[0]+E*d[0],A*a[1]+B*b[1]+C*c[1]+E*d[1]])}};
    if(t=='U'){const h=D*1.3+3;bz(P,[P[0]+P[2]*h,P[1]+P[3]*h],[Q[0]-Q[2]*h,Q[1]-Q[3]*h],Q,14)}
    else if(u>.6&&w>.6&&u<70&&w<70){const X=[P[0]+P[2]*u,P[1]+P[3]*u],h=min(u,w),th=acos(cl(ct,-1,1)),k=4/3*tan(th/4)/tan(th/2),A=[X[0]-P[2]*h,X[1]-P[3]*h],B=[X[0]+Q[2]*h,X[1]+Q[3]*h];if(u-h>.03)p.push([P[0],P[1]]);bz(A,[A[0]+P[2]*h*k,A[1]+P[3]*h*k],[B[0]-Q[2]*h*k,B[1]-Q[3]*h*k],B,max(5,min(14,round(h*th/1.2))));if(w-h>.03)p.push([Q[0],Q[1]])}   // прямо до початку дуги, дуга, прямо
    else{const h=D*.4;bz(P,[P[0]+P[2]*h,P[1]+P[3]*h],[Q[0]-Q[2]*h,Q[1]-Q[3]*h],Q,max(4,min(14,round(D/2))))}
    const g=new Way(p.filter((q,k)=>!k||hypot(q[0]-p[k-1][0],q[1]-p[k-1][1])>.02)).bends(2.3),m={e,i,o,j,t,rk,g,L:g.L,id:J.M.length,cf:new Map()};let v=99;for(let k=0;k<g.n;k++)v=min(v,g.vk[k]);m.v=v;J.M.push(m);e.mv[i].push(m);return m}
  // де два проїзди сходяться: найменша відстань і після якої позначки кожен уже вільний
  meet(a,b){let f=a.cf.get(b);if(f!==undefined)return f;if(a.e==b.e&&a.i==b.i){a.cf.set(b,null);b.cf.set(a,null);return null}let d=1e9,ea=0,eb=0;const P=[0,0,0,0,1],Q=[0,0,0,0,1],na=max(3,round(a.L/1.4)),nb=max(3,round(b.L/1.4));for(let i=0;i<=na;i++){const s=a.L*i/na;a.g.at(s,0,P,P[4]);Q[4]=1;for(let j=0;j<=nb;j++){const r=b.L*j/nb;b.g.at(r,0,Q,Q[4]);const h=hypot(P[0]-Q[0],P[1]-Q[1]);if(h<d)d=h;if(h<3){ea=max(ea,s);eb=max(eb,r)}}}
    const mg=a.o==b.o&&a.j==b.j;if(d>=3){a.cf.set(b,null);b.cf.set(a,null);return null}a.cf.set(b,f={d,me:ea,it:eb,mg});b.cf.set(a,{d,me:eb,it:ea,mg});return f}
}

/* ---------- потік ---------- */
// l довжина, h пів ширини, f передній звис, b база, a розгін, d гальмування
export const TY={sedan:{l:4.62,h:.91,f:.90,b:2.70,a:1.9,d:2.4},hatch:{l:4.20,h:.89,f:.84,b:2.60,a:1.9,d:2.4},suv:{l:4.46,h:.93,f:.88,b:2.68,a:1.8,d:2.4},wagon:{l:4.70,h:.91,f:.90,b:2.72,a:1.8,d:2.4},old:{l:4.16,h:.82,f:.76,b:2.44,a:1.6,d:2.3},van:{l:5.92,h:1.0,f:1.0,b:3.66,a:1.4,d:2.1},mar:{l:7.4,h:1.14,f:1.48,b:3.84,a:1.3,d:1.9},bus:{l:12,h:1.27,f:2.72,b:5.95,a:1.0,d:1.5}};
const sm=x=>x*x*(3-2*x),T2=1.15;
export class Flow{
  constructor({n=46,R=660}){this.n=n;this.R=R;this.cars=[];this.q=rnd(.731);this.t=0;this.fx=0;this.fy=0;this.o=[0,0,0,0,1];this.X=[];this.touch=[];this.J=new Set();this.live=null}
  graph(g){this.g=g;this.J.clear();this.pool=null;if(!g){this.cars.length=0;return}for(const c of this.cars)if(c.m){c.was=1;c.H=null;c.ch=[];c.hs=[]}else this.attach(c)}
  region(x,y){this.fx=x;this.fy=y;const g=this.g;if(!g)return;const R=this.R,P=[];let W=0;for(const e of g.E){if(e.dead||e.L<14)continue;const a=e.g;let k=0;const n=max(1,round(e.L/60));for(let i=0;i<=n;i++){const r=a.at(e.L*i/n,0,this.o);const h=hypot(r[0]-x,r[1]-y);if(h<R)k+=.45+1.5*(1-h/R)}if(!k)continue;const w=e.L*k/(n+1)*e.ln.length*(FLOW[e.k.c]||.2);W+=w;P.push([e,w])}this.pool=P;this.W=W;this.w0=min(this.n,max(P.length?3:0,round(W/62)))}
  get want(){return round((this.w0||0)*(this.dens??1))}
  kind(e){const h=this.q(),w=e.k.w;if((w>=8||e.k.ow&&w>7)&&h<.075)return h<.045?'bus':'mar';return h<.13?'van':h<.34?'sedan':h<.57?'hatch':h<.82?'suv':h<.94?'wagon':'old'}
  // нова машина: спершу будь-де, потім лише там, де її не видно
  spawn(seen,first){const P=this.pool;if(!P||!P.length)return null;const o=this.o;let best=null,bw=-1;for(let k=0;k<(first?30:16);k++){let w=this.q()*this.W,e=P[0][0];for(const p of P){w-=p[1];if(w<=0){e=p[0];break}}const t=this.kind(e),T=TY[t],n=e.ln.length;this.g.junction(e.b);this.g.junction(e.a);const a=e.ca+T.b+1,b=e.L-e.cb-T.f-3;if(b-a<4)continue;const i=T.l>7?n-1:floor(this.q()*n),s=a+(b-a)*this.q();e.g.at(s,e.ln[i],o);const x=o[0],y=o[1],d=hypot(x-this.fx,y-this.fy);if(d>this.R)continue;
      if(!first&&(d<46||seen&&seen(x,y,3)))continue;let ok=true;for(const q of this.cars)if(hypot(q.x-x,q.y-y)<(T.l+q.T.l)/2+(q.e==e&&!q.m&&q.li==i?(q.s<s?10+q.v*2.6:12):2.5)){ok=false;break}if(!ok)continue;for(const X of this.X)if(hypot(X[0]-x,X[1]-y)<X[2]+4){ok=false;break}if(!ok)continue;const z=first?1:(1.3-d/this.R)*(.5+this.q());if(z>bw){bw=z;best={t,T,e,li:i,s,x:o[0],y:o[1],ux:o[2],uy:o[3]};if(first)break}}
    if(!best)return null;const c=best,T=c.T;c.off=c.e.ln[c.li];{let v=c.e.v*.75;const g=c.e.g.bends(2.3),q=c.e.L-c.e.cb-c.s-T.f;v=min(v,sqrt(3.4*max(.2,q-1)));for(let i=1;i<g.n;i++){const d=g.c[i]-c.s;if(d>-4)v=min(v,sqrt(g.vk[i]**2+3.4*max(0,d)))}c.v=v}c.k=.86+.24*this.q();c.a=0;c.br=0;c.wt=0;c.m=null;c.H=null;c.ch=[];c.hs=[];c.lc=null;c.sv=null;c.dw=0;c.h=1;c.sr=this.q();c.dist=this.q()*9;c.st=0;c.age=0;const r=c.e.g.at(c.s-T.b,c.off,o);c.rx=r[0];c.ry=r[1];c.e.g.at(c.s,c.off,o);this.body(c,o[0],o[1]);this.plan(c);return c}
  body(c,fx,fy){const T=c.T;let X=fx-c.rx,Y=fy-c.ry;const L=hypot(X,Y)||1;X/=L;Y/=L;c.ux=X;c.uy=Y;c.rx=fx-X*T.b;c.ry=fy-Y*T.b;const k=T.l/2-T.f;c.x=fx-X*k;c.y=fy-Y*k}
  // куди повернути далі: зі своєї смуги, більшість лишається на великій вулиці. Якщо за вузлом стати ніде, шлях планується одразу через наступний
  turn(c,M){let W=0;const w=M.map(m=>{let k=m.o.k.w**2*(m.t=='S'?2.4:m.t=='U'?.01:1)*(m.o.dead?1e-5:1)*(FLOW[m.o.k.c]||.2);if(c.T.l>7){if(m.o.k.w<8&&!(m.o.k.ow&&m.o.k.w>7))k*=.002;if(m.t=='R')k*=.3}W+=k;return k});let r=this.q()*W;for(let i=0;i<M.length;i++){r-=w[i];if(r<=0)return M[i]}return M[0]}
  plan(c){const g=this.g,H=c.ch=[];let e=c.e,i=c.li;for(let k=0;k<10;k++){g.junction(e.b);const M=e.mv&&e.mv[i];if(!M||!M.length)break;const m=k==0&&c.pre&&M.includes(c.pre)?c.pre:this.turn(c,M),o=m.o;H.push(m);g.junction(o.b);if(o.b.exit||o.L-o.ca-o.cb>=c.T.l+1.4)break;e=o;i=m.j}c.nx=H[0]||null;c.H=null;c.pre=null;if(H.length){const m=H[H.length-1],q=m.o.mv&&m.o.mv[m.j];if(q&&q.length&&!m.o.b.exit)c.pre=this.turn(c,q)}
    c.bs=null;if(c.T.l>7&&c.e.st)for(const z of c.e.st)if(z.s>c.s+9&&z.s<c.e.L-c.e.cb-1&&z.p!=c.sv&&(!c.bs||z.s<c.bs.s))c.bs=z}
  // хто попереду на моєму шляху і скільки до нього метрів
  lead(c,see){const T=c.T,m=c.m,e=c.e;let L=null,G=1e9;if(!m){const Q=e.Q[c.li];for(let j=Q.indexOf(c)+1;j<Q.length;j++)if(Q[j]!=c&&Q[j].s>c.s){const q=Q[j];L=q;G=q.s-(q.T.l-q.T.f)-c.s-T.f;break}
      if(c.lc&&c.lc.t<.55)for(const q of e.Q[c.lc.i])if(q!=c&&q.s>c.s){const h=q.s-(q.T.l-q.T.f)-c.s-T.f;if(h<G){G=h;L=q}break}
      if(L||!c.H){this.gp=G;return L}}
    let b=m?-c.s:e.L-e.cb-c.s;for(const n of c.ch){if(b>see)break;for(const h of n.e.b.J.H){const q=h.c;if(q==c||!h.z||h.m!=n&&(h.m.e!=n.e||h.m.i!=n.i))continue;const p=this.pos(h);if(p<=-b)continue;const r=p-(q.T.l-q.T.f);if(h.m!=n&&r>4.5)continue;const z=r+b-T.f;if(z<G){G=z;L=q}}if(L)break;
      b+=n.L;const Q=n.o.Q[n.j],q=Q[0];if(q&&q!=c){G=b+q.s-(q.T.l-q.T.f)-n.o.ca-T.f;L=q;break}b+=n.o.L-n.o.ca-n.o.cb}
    this.gp=G;return L}
  attach(c){                                                            // граф перебудувався: знайти ту саму смугу
    let B=null,D=1.6;const r=[0,0],x=c.rx+c.ux*c.T.b,y=c.ry+c.uy*c.T.b,o=this.o;c.hs=[];c.H=null;c.ch=[];for(const e of this.g.E){const a=e.a,b=e.b;if(max(a.x,b.x)+e.L<x||min(a.x,b.x)-e.L>x||max(a.y,b.y)+e.L<y||min(a.y,b.y)-e.L>y)continue;const[d,s]=e.g.near(x,y,r);if(d>e.k.w/2+1)continue;e.g.at(s,0,o);if(o[2]*c.ux+o[3]*c.uy<.7)continue;for(let i=0;i<e.ln.length;i++){e.g.at(s,e.ln[i],o);const h=hypot(o[0]-x,o[1]-y);if(h<D){D=h;B=[e,i,s]}}}
    if(!B){c.gone=1;return}c.e=B[0];c.li=B[1];c.s=B[2];c.m=null;c.lc=null;c.off=c.e.ln[c.li];c.h=1;this.g.junction(c.e.a);this.plan(c)}

  tick(dt,t,seen){this.t=t;const g=this.g;if(!g||!this.pool)return;const C=this.cars,o=this.o;
    for(let i=C.length-1;i>=0;i--)if(C[i].gone){this.drop(C[i]);C[i]=C[C.length-1];C.pop()}
    if(this.live===null){for(let i=0;i<this.want;i++){const c=this.spawn(null,true);if(!c)break;C.push(c)}this.live=1}else if(C.length<this.want&&(this.sp=(this.sp||0)+1)%5==0){const c=this.spawn(seen,false);if(c)C.push(c)}
    /* черги по смугах */
    for(const q of this.touch)q.length=0;this.touch.length=0;const put=(q,c)=>{if(!q.length)this.touch.push(q);q.push(c)};
    for(const c of C)if(!c.m){put(c.e.Q[c.li],c);if(c.lc&&c.lc.t<.6)put(c.e.Q[c.lc.i],c)}for(const q of this.touch)if(q.length>1)q.sort((a,b)=>a.s-b.s);
    for(const J of this.J){const H=J.H;for(let i=H.length-1;i>=0;i--){const h=H[i];if(h.c.gone||h.z==2&&this.rear(h)>h.m.L+.4){H.splice(i,1);const k=h.c.hs.indexOf(h);if(k>=0)h.c.hs.splice(k,1)}}if(!H.length)this.J.delete(J)}
    /* дозволи на в'їзд: на весь ланцюжок одразу або ніяк, тому ніхто не застрягає посередині */
    for(const c of C){if(c.m||!c.nx)continue;const e=c.e,d=e.L-e.cb-c.s-c.T.f;if(c.H){if(e.b.sg&&d>c.v*c.v/6.2+.5&&g.light(e,t)<2)this.drop(c);continue}
      if(c.bs||d>max(14,c.v*4.6))continue;const Q=e.Q[c.li];let ok=true;for(let j=Q.indexOf(c)+1;j<Q.length;j++)if(!Q[j].H||Q[j].lc&&Q[j].lc.i==c.li){ok=false;break}if(!ok)continue;
      let D=d;for(let k=0;k<c.ch.length&&ok;k++){const m=c.ch[k];ok=this.may(c,m,m.e.b.J,D,k==c.ch.length-1);D+=m.L+m.o.L-m.o.ca-m.o.cb}if(!ok)continue;
      c.H=c.nx;c.wt=0;for(const m of c.ch){const J=m.e.b.J,h={c,m,z:0,d:0};J.H.push(h);c.hs.push(h);this.J.add(J)}}
    /* рух */
    for(const c of C){const T=c.T,e=c.e,m=c.m,way=m?m.g:e.g;let v0=(m?min(m.o.v,e.v):e.v)*c.k,A=9;const v=c.v,see=max(30,v*4.5);
      const idm=(gap,vl,s0,tt=T2)=>{const s=s0+max(0,v*tt+v*(v-vl)/(2*sqrt(T.a*T.d))),q=s/max(gap,.15);A=min(A,T.a*(1-q*q))},slow=(d,vc)=>{if(vc>=v)return;const n=(v*v-vc*vc)/(2*max(d,.4));if(n>T.d*.55)A=min(A,-n*1.04);else if(n>T.d*.38)A=min(A,0)};
      const halt=d=>{d-=.25;if(d<.05){A=min(A,v>.4?-5:-1.5);return}const n=v*v/(2*d);if(n>T.d*.52)A=min(A,-n*1.06);else if(n>T.d*.40)A=min(A,-.05);else if(d<v*1.1+.6)A=min(A,.35)};
      // вигини попереду
      const vk=way.bends(2.3).vk;for(let i=max(1,c.h-1);i<way.n;i++){const d=way.c[i]-c.s;if(d>see)break;if(vk[i]<v0+2)d<0?v0=min(v0,vk[i]):slow(d,vk[i])}
      const togo=m?m.L-c.s:e.L-e.cb-c.s,L=this.lead(c,see),gap=this.gp;
      if(L)idm(gap,L.v,2);
      if(m){let D=togo;for(const n of c.ch){if(n!==m)D+=n.L;D+=n.o.L-n.o.ca-n.o.cb;if(D>see)break;const q=c.ch[c.ch.indexOf(n)+1]||c.pre;if(q)slow(D,min(q.v,q.o.v))}}
      if(!m){if(!c.H&&c.nx){const d=togo-T.f;if(d<see)halt(d)}else if(c.H){let D=togo;for(const n of c.ch){slow(D,min(n.v,n.o.v));D+=n.L+n.o.L-n.o.ca-n.o.cb;if(D>see)break}if(c.pre&&D<see)slow(D,min(c.pre.v,c.pre.o.v))}
        if(c.bs){const d=c.bs.s-c.s-T.f;if(d<see)halt(d);if(d<1.6&&v<.15){c.dw+=dt;if(c.dw>c.bs.w){c.dw=0;c.sv=c.bs.p;c.bs=null}}}
        if(e.X)for(const x of e.X)if(x.on>0&&x.s<e.L-e.cb+2.5){const d=x.s-3-c.s-T.f;if(d>-1.2&&d<see&&(d>v*v/7.5||v<1))halt(d)}
        // обминути автобус, що стоїть, або дуже повільного
        if(!c.lc&&e.ln.length>1&&L&&L.e==e&&!L.m&&gap<26&&(L.bs&&L.v<3||L.v<v0*.45)&&togo>max(45,v*5)&&!c.H&&c.T.l<7){for(const i of[c.li-1,c.li+1]){if(i<0||i>=e.ln.length)continue;let ok=true;for(const q of e.Q[i]){const z=q.s-c.s;if(z>0?z<q.T.l+7+max(0,v-q.v)*3:-z<T.l+6+max(0,q.v-v)*3+q.v*.6){ok=false;break}}if(ok){c.lc={i:c.li,o:c.off,t:0};c.li=i;this.plan(c);break}}}}
      {const n=m||c.H;if(n){const J=n.o,D=m?-c.s:togo;if(J.X)for(const x of J.X)if(x.on>0&&x.s<J.ca+22){const d=D+n.L+x.s-J.ca-3-T.f;if(d>-1.2&&d<see&&(d>v*v/7.5||v<1))halt(d)}if(n.e.X)for(const x of n.e.X)if(x.on>0&&x.s>=n.e.L-n.e.cb+2.5){const d=D+x.s-(n.e.L-n.e.cb)-3-T.f;if(d>-1.2&&d<see&&(d>v*v/7.5||v<1))halt(d)}}}
      if(this.X.length){const N=this.N1??=[];N.length=0;const rch=min(see,T.f+4+v*v/3.4)+4;for(const x of this.X){const dx=x[0]-c.x,dy=x[1]-c.y,al=dx*c.ux+dy*c.uy;if(al>0&&al<rch+3&&abs(dx*c.uy-dy*c.ux)<4+al*.75)N.push(x)}
        if(N.length){const F=this.F1??=[0,0,0,0,1];F[4]=c.h;scan:for(let d=T.f+.4;d<rch-4;d+=1.7){const s=c.s+d;if(m&&s>m.L)m.o.g.at(m.o.ca+s-m.L,m.o.ln[m.j],F);else if(!m&&s>e.L-e.cb){if(!c.H)break;c.H.g.at(s-(e.L-e.cb),0,F)}else way.at(s,m?0:c.off,F,F[4]);for(const x of N){const r=x[2]+T.h+.12;if((F[0]-x[0])**2+(F[1]-x[1])**2<r*r){const al=(x[3]||0)*F[2]+(x[4]||0)*F[3];if(al<1.2)halt(d-T.f-1.1);else idm(max(.05,d-T.f-.2),al,1.4,.8);break scan}}}}}
      idm(1e4,v,2);{const f=v/max(v0,.5);const fr=v>v0?-T.d*(1-1/(f*f))*.8:T.a*(1-f*f*f*f);A=min(A,fr)}
      A=cl(A,-7.5,T.a);c.a+=(A-c.a)*min(1,dt*(A<c.a?9:4));let nv=v+c.a*dt;if(nv<0){nv=0;c.a=max(c.a,0)}if(nv<.04&&A<.05)nv=0;c.v=nv;const st=(v+nv)/2*dt;c.s+=st;c.dist+=st;c.age+=dt;c.br+=((c.a<-.55||nv<.2?1:0)-c.br)*min(1,dt*9);c.wt=nv<.3?c.wt+dt:0;
      if(c.lc){c.lc.t+=dt/3.4*cl(nv/5);if(c.lc.t>=1){c.lc=null;c.off=e.ln[c.li]}else c.off=c.lc.o+(e.ln[c.li]-c.lc.o)*sm(c.lc.t)}
      /* межі ланок */
      if(!c.m){const end=e.L-e.cb;if(c.nx){if(c.s>=end){if(c.H){c.m=c.H;c.s-=end;c.h=1;c.lc=null;const h=c.hs.find(h=>h.m==c.m);if(h)h.z=1}else{c.s=end;c.v=0}}}else if(c.s>=e.L-1){c.gone=1;continue}}
      if(c.m&&c.was&&c.s>=c.m.L-.05){c.was=0;c.m=null;this.attach(c);if(c.gone)continue}
      if(c.m&&c.s>=c.m.L){const n=c.m;c.s=n.o.ca+c.s-n.L;c.e=n.o;c.li=n.j;c.off=c.e.ln[c.li];c.m=null;c.H=null;c.h=1;const h=c.hs.find(h=>h.m==n);if(h){h.z=2;h.d=c.dist-(c.s-n.o.ca)}c.ch.shift();if(c.ch.length){c.nx=c.H=c.ch[0];c.bs=null}else this.plan(c)}
      const w=c.m?c.m.g:c.e.g;w.at(c.s,c.m?0:c.off,o,c.h);c.h=o[4];const px=c.ux,py=c.uy;this.body(c,o[0],o[1]);const an=atan2(c.ux*o[3]-c.uy*o[2],c.ux*o[2]+c.uy*o[3]);c.st+=(cl(an,-.62,.62)-c.st)*min(1,dt*10);
      const d=hypot(c.x-this.fx,c.y-this.fy);if(d>this.R*1.15||(d>this.R*.8||c.wt>45||C.length>this.want+1)&&c.age>4&&!(seen&&seen(c.x,c.y,7)))c.gone=1}}
  drop(c){for(const h of c.hs)if(!h.z||c.gone){const H=h.m.e.b.J.H,i=H.indexOf(h);if(i>=0)H.splice(i,1)}c.hs=c.gone?[]:c.hs.filter(h=>h.z);c.H=null}
  pos(h){return h.z==1?h.c.s:h.z?h.m.L+h.c.dist-h.d:-1e3}
  rear(h){return this.pos(h)-(h.c.T.l-h.c.T.f)}
  may(c,m,J,d,last=true){const g=this.g,e=c.e;if(e.b.sg){const l=g.light(e,this.t);if(l==0||l==1&&d>c.v*c.v/6.2+.5)return false}const deg=J.v.k.length;
    for(const h of J.H){const q=h.c;if(q==c)continue;const f=g.meet(m,h.m);if(!f||f.d>c.T.h+q.T.h+.35)continue;if(f.mg?h.z==2:this.rear(h)>f.it+.5)continue;return false}
    if(last&&deg>2){const o=m.o,Q=o.Q[m.j];let fr=o.L-o.ca-(o.b.exit?0:o.cb||0)+2;if(Q.length){const q=Q[0];fr=q.s-(q.T.l-q.T.f)-o.ca+(q.v>2?q.v*2.6:0)}for(const h of J.H)if(h.c!=c&&h.m.o==o&&h.m.j==m.j&&h.z<2)fr-=h.c.T.l+2.5;if(fr<c.T.l+1.4&&!o.b.exit&&!(Q.length==0&&c.wt>12))return false}
    if(deg<3)return true;const late=c.wt>9,tc=(max(0,d)+m.L+c.T.l)/max(3.6,c.v*.55+2.2);
    for(const f of J.v.I){if(f==e)continue;for(let i=0;i<f.Q.length;i++){const Q=f.Q[i];let q=null;for(let j=Q.length-1;j>=0;j--)if(!Q[j].H&&!(Q[j].lc&&Q[j].lc.i==i)){q=Q[j];break}if(!q||!q.nx||q.li!=i)continue;const n=q.nx;const ql=q.wt>9;if(ql==late?n.rk>m.rk||n.rk==m.rk&&!(q.wt>c.wt+.2&&q.wt>.5):!ql)continue;if(f.b.sg&&g.light(f,this.t)<2)continue;const z=g.meet(m,n);if(!z||z.d>c.T.h+q.T.h+.35)continue;if(q.v<.4&&q.wt>2.5&&!ql)continue;const tq=(f.L-f.cb-q.s-q.T.f)/max(q.v,3);if(tq<tc+.9&&tq<9)return false}}
    return true}
}

/* ---------- люди: тротуари вздовж вулиць і всі стежки одним графом ---------- */
const cross=(P,Q,f)=>{for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],X=b[0]-a[0],Y=b[1]-a[1];for(let j=1;j<Q.length;j++){const c=Q[j-1],d=Q[j],U=d[0]-c[0],V=d[1]-c[1],D=X*V-Y*U;if(abs(D)<1e-6)continue;const t=((c[0]-a[0])*V-(c[1]-a[1])*U)/D,w=((c[0]-a[0])*Y-(c[1]-a[1])*X)/D;if(t>=0&&t<=1&&w>=0&&w<=1)f(i,t,j,w,abs(D)/(hypot(X,Y)*hypot(U,V)||1))}}};
export class Paths{
  constructor(G){this.G=G;this.links=[]}
  *build(N,graph){this.N=N;const G=this.G,I=[],C=60,gr=new Map(),bx=l=>{let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const p of l){a=min(a,p[0]);b=min(b,p[1]);c=max(c,p[0]);d=max(d,p[1])}return[a,b,c,d]},reg=(M,o,b)=>{for(let i=floor(b[0]/C);i<=floor(b[2]/C);i++)for(let j=floor(b[1]/C);j<=floor(b[3]/C);j++){const k=i*65536+j;(M.get(k)||M.set(k,[]).get(k)).push(o)}},get=(M,b)=>{const S=new Set();for(let i=floor(b[0]/C);i<=floor(b[2]/C);i++)for(let j=floor(b[1]/C);j<=floor(b[3]/C);j++)for(const o of M.get(i*65536+j)||[])S.add(o);return S};
    const add=(r,l,w,c)=>{if(l.length<2)return;const q={r,i:I.length,l,w,ow:0,c,ly:r.ly||0,br:r.br,bb:bx(l)};I.push(q);reg(gr,q,q.bb)};let n=0;
    for(const r of G.roads){if(r.br=='tunnel'||r.l.length<2)continue;if(r.c=='path'){if(r.sub!='steps'&&r.br!='bridge'&&r.w<6)add(r,r.l,r.w,r.sub=='pedestrian'?'ped':'path')}
      else if(STREET(r)&&r.w>5&&r.w<16&&r.br!='bridge'){const p=N.prof(r),S=new Way(soft(r.l,r.w));for(const[k,s]of[['R',1],['L',-1]])if(p[k]){const o=(p.h+p.g+p.k*.5)*s,l=[];for(let i=0;i<S.n;i++)l.push([S.X[i]+S.M[i]*o,S.Y[i]+S.N[i]*o]);add(r,l,p.k,'side')}}if(++n%60==0)yield}yield;
    const near=(x,y,b)=>get(gr,b||[x-3,y-3,x+3,y+3]);const{nodes,links}=yield*weave(I,near,{tee:3.4,weld:3.2,same:(a,b)=>a.c==b.c&&abs(a.w-b.w)<.6});yield;
    // хвости тротуарів, що лишились на проїзній частині, зайві
    const onRoad=v=>{for(const r of N.roads([v.x-1,v.y-1,v.x+1,v.y+1],8)){if(!STREET(r)||r.w<5)continue;for(let i=1;i<r.l.length;i++){const a=r.l[i-1],b=r.l[i],X=b[0]-a[0],Y=b[1]-a[1],t=cl(((v.x-a[0])*X+(v.y-a[1])*Y)/(X*X+Y*Y||1));if(hypot(a[0]+X*t-v.x,a[1]+Y*t-v.y)<r.w/2+.6)return true}}return false};
    let q=nodes.filter(v=>v.k.length==1);while(q.length){const u=[];for(const v of q){const k=v.k[0];if(!k||v.k.length!=1||k.c!='side'||k.L>26||!onRoad(v))continue;k.gone=1;v.k=[];const o=k.a==v?k.b:k.a;o.k=o.k.filter(z=>z!=k);if(o.k.length==1)u.push(o)}q=u;yield}
    // де стежка перетинає проїзну частину
    const lg=new Map();for(const k of graph.links){k.bb=bx(k.p);reg(lg,k,k.bb);for(const e of k.e)e.X=null}n=0;const L=[];for(const k of links){if(k.gone)continue;L.push(k);k.g=new Way(soft(k.p,2.2));k.L=k.g.L;k.xr=[];const P=[];for(let i=0;i<k.g.n;i++)P.push([k.g.X[i],k.g.Y[i]]);for(const z of get(lg,bx(P))){const Q=[],g=z.g;for(let i=0;i<g.n;i++)Q.push([g.X[i],g.Y[i]]);cross(P,Q,(i,t,j,w,sn)=>{if(sn<.42)return;const s=k.g.c[i-1]+(k.g.c[i]-k.g.c[i-1])*t,u=g.c[j-1]+(g.c[j]-g.c[j-1])*w;if(k.xr.some(x=>abs(x.s-s)<2&&x.k==z))return;const x={s,k:z,h:z.w/2/sn+.5,on:0,E:[]};for(const e of z.e){const y={s:e.f>0?u:z.L-u,get on(){return x.on}};x.E.push([e,y]);(e.X??=[]).push(y)}k.xr.push(x)})}k.xr.sort((a,b)=>a.s-b.s);if(++n%50==0)yield}
    for(const k of L)for(const x of k.xr){x.x=0;const o=k.g.at(x.s,0,[0,0,0,0,1]);x.x=o[0];x.y=o[1]}this.links=L;this.nodes=nodes;return this}
  // стежка крізь будинок не годиться (арки, прибудови); перевіряємо, коли туди вперше хочуть піти
  ok(k){if(k.ok!==undefined)return k.ok;const o=[0,0,0,0,1];let tr=0;for(let s=1;s<k.L;s+=2.2)for(const e of[-.45,.45]){k.g.at(s,e,o,o[4]);const b=this.G.inside(o[0],o[1]);if(b&&!(b.m>2.2))return k.ok=false;if(e>0||k.xr.some(x=>abs(x.s-s)<x.h+2.6))continue;let on=0;for(const r of this.N.roads([o[0]-.5,o[1]-.5,o[0]+.5,o[1]+.5],8)){const rl=r.c=='transit'||r.c=='rail';if(!rl&&(!STREET(r)||r.w<5.7||r.w>15))continue;for(let i=1;i<r.l.length;i++){const a=r.l[i-1],c=r.l[i],X=c[0]-a[0],Y=c[1]-a[1],t=cl(((o[0]-a[0])*X+(o[1]-a[1])*Y)/(X*X+Y*Y||1));const d=hypot(a[0]+X*t-o[0],a[1]+Y*t-o[1]);if(rl){if(d<1.75)on=1}else if(d<r.w/2-.2)return k.ok=false}}tr=on?tr+1:0;if(tr>3)return k.ok=false}return k.ok=true}
}
export class Crowd{
  constructor({n=52,R=250}){this.n=n;this.R=R;this.men=[];this.q=rnd(.417);this.o=[0,0,0,0,1];this.fx=0;this.fy=0;this.dens=1}
  graph(p){this.p=p;this.pool=null;if(!p){this.men.length=0;return}for(const m of this.men){let B=null,D=2.4;const r=[0,0];for(const k of p.links){if(k.bbx===undefined){k.bbx=1}if(min(k.a.x,k.b.x)-k.L>m.x||max(k.a.x,k.b.x)+k.L<m.x||min(k.a.y,k.b.y)-k.L>m.y||max(k.a.y,k.b.y)+k.L<m.y)continue;k.g.near(m.x,m.y,r);if(r[0]<D&&p.ok(k)){D=r[0];B=[k,r[1]]}}if(m.xr){m.xr.on=max(0,m.xr.on-1);m.xr=null}if(B){m.k=B[0];m.s=B[1]}else m.gone=1}}
  region(x,y){this.fx=x;this.fy=y;if(!this.p)return;const P=[],o=this.o,R=this.R;let W=0,L=0;for(const k of this.p.links){if(min(k.a.x,k.b.x)-k.L>x+R||max(k.a.x,k.b.x)+k.L<x-R||min(k.a.y,k.b.y)-k.L>y+R||max(k.a.y,k.b.y)+k.L<y-R)continue;let q=0;const n=max(1,round(k.L/25));for(let i=0;i<=n;i++){k.g.at(k.L*i/n,0,o);const d=hypot(o[0]-x,o[1]-y);if(d<R)q+=1-.7*d/R}if(!q)continue;const w=k.L*q/(n+1)*(k.c=='ped'?3.2:k.c=='side'?1.1:.8);W+=w;P.push([k,w])}this.pool=P;this.W=W}
  get want(){return this.pool&&this.pool.length?min(this.n,round(this.W/34*this.dens)):0}
  spawn(seen,first){for(let t=0;t<14;t++){let w=this.q()*this.W,k=null;for(const p of this.pool){w-=p[1];if(w<=0){k=p[0];break}}if(!k||k.L<4)continue;const s=this.q()*k.L,o=k.g.at(s,0,this.o),x=o[0],y=o[1],d=hypot(x-this.fx,y-this.fy);if(d>this.R||!first&&(d<28||seen&&seen(x,y,1.2))||k.xr.some(z=>abs(z.s-s)<z.h+1)||!this.p.ok(k))continue;const q=this.q()<.5?1:-1;return{k,s,d:q,x,y,a:atan2(o[3]*q,o[2]*q),v:1.02+this.q()*.55,ph:this.q()*6.28,am:1,ps:0,o:.12+this.q()*.42,sr:this.q(),h:.90+this.q()*.17,w:0,xr:null,xp:null}}return null}
  // чи можна ступити на проїзну частину: жодна машина не встигне доїхати
  safe(x,g,t){for(const[e,y]of x.E){if(e.b.sg&&e.L-y.s<26&&e.a.sg!=e.b.sg&&g.light(e,t)==2){let near=false;for(const Q of e.Q)for(const c of Q)if(c.s<y.s+4&&c.s>y.s-55)near=true;if(near)return false}for(const Q of e.Q)for(const c of Q){const d=y.s-c.s-c.T.f;if(d<-c.T.l-1.5||d>70)continue;if(d<2.6)return false;if(c.v>.6&&(d<c.v*c.v/6.5+4||d/c.v<4.2&&!x.on))return false}for(const v of[e.a,e.b])if(v.J)for(const h of v.J.H){const c=h.c;if(h.z==1&&(h.m.o==e||h.m.e==e)&&hypot(c.x-x.x,c.y-x.y)<11+c.v*2)return false}}return true}
  // трамвай близько: не ступати на рейки; хто вже на них, іде далі
  rail(m){const T=this.trams;if(!T||!T.length)return false;const x=m.x+cos(m.a)*1.1,y=m.y+sin(m.a)*1.1;let now=false,nx=false;for(const d of T){const a=d[0]-m.x,b=d[1]-m.y;if(a*a+b*b<2.6)now=true;const u=d[0]-x,v=d[1]-y;if(u*u+v*v<3.2)nx=true}return nx&&!now}
  tick(dt,t,seen,g){const M=this.men,o=this.o;if(!this.p||!this.pool)return;for(let i=M.length-1;i>=0;i--)if(M[i].gone){const m=M[i];if(m.xr)m.xr.on=max(0,m.xr.on-1);M[i]=M[M.length-1];M.pop()}const w=this.want;if(!this.full){while(M.length<w){const m=this.spawn(null,true);if(!m)break;M.push(m)}this.full=1}else if(M.length<w&&(this.sp=(this.sp||0)+1)%7==0){const m=this.spawn(seen,false);if(m)M.push(m)}
    for(const m of M){let go=1;const k=m.k;if(m.ps>0){m.ps-=dt;go=0;if(m.ps<=0&&m.tn){m.d=-m.d;m.tn=0}}
      else{const xs=k.xr;if(m.xr){if((m.s-m.xr.s)*m.d>m.xr.h+.2||m.xr.k0!==k&&m.k!==m.xk){m.xr.on=max(0,m.xr.on-1);m.xr=null}}
        if(!m.xr)for(const x of xs){const d=(x.s-m.s)*m.d-x.h-.35;if(d>-x.h&&d<m.v*dt+.12){if(this.safe(x,g,t)){x.on++;m.xr=x;m.xk=k;m.w=0}else{go=0;m.w+=dt;if(m.w>24){m.w=0;m.ps=.4;m.tn=1}}break}}}
      if(go&&this.rail(m))go=0;
      m.am+=((go?1:0)-m.am)*min(1,dt*(go?4:7));if(go||m.am>.05){const sp=m.v*(m.xr?1.18:1)*m.am*(go?1:.0);m.s+=sp*dt*m.d;m.ph+=sp*dt*4.72/m.h}
      if(m.s<0||m.s>k.L){const v=m.s<0?k.a:k.b,ov=m.s<0?-m.s:m.s-k.L;let B=null,W=-1;k.g.at(m.s<0?0:k.L,0,o);const ux=o[2]*m.d,uy=o[3]*m.d;for(const q of v.k){if(q==k||q.gone||!this.p.ok(q))continue;const f=q.a==v;q.g.at(f?.5:q.L-.5,0,o);const c=(o[2]*ux+o[3]*uy)*(f?1:-1),z=(c<-.55?.02:exp2(c*1.6))*(q.L<3?.5:1)*(q.a.k.length<2||q.b.k.length<2?.25:1)*(.35+this.q());if(z>W){W=z;B=[q,f]}}
        if(m.xr){m.xr.on=max(0,m.xr.on-1);m.xr=null}if(B){m.k=B[0];m.d=B[1]?1:-1;m.s=B[1]?ov:B[0].L-ov}else{m.s=cl(m.s,0,k.L);m.ps=.8+this.q()*2.2;m.tn=1}}
      m.k.g.at(cl(m.s,0,m.k.L),m.o*m.d*min(1,m.k.w*.45),o);const a=atan2(o[3]*m.d,o[2]*m.d);let da=a-m.a;while(da>PI)da-=2*PI;while(da<-PI)da+=2*PI;m.a+=da*min(1,dt*5.5);{const X=o[0]-m.x,Y=o[1]-m.y,D=hypot(X,Y),e=min(1,dt*7,(m.v*1.35*dt+.002)/(D+1e-6));m.x+=X*e;m.y+=Y*e}
      const d=hypot(m.x-this.fx,m.y-this.fy);if(d>this.R*1.25||(d>this.R||M.length>w+2)&&!(seen&&seen(m.x,m.y,2)))m.gone=1}}
}
const exp2=x=>Math.exp(x);

/* ---------- трамвай на справжніх коліях ---------- */
// склад із трьох секцій тримає слід, яким проїхав ніс; машини бачать його тіло й кілька метрів колії попереду
export const TRAM={f:[2.40,7.50,4.90],m:[12.0,14.4,13.22],b:[18.92,24.02,21.52],l:26.5};   // відстань від носа: перша й друга опорні точки, центр секції
export class Rails{
  constructor({n=5,R=640}){this.n=n;this.R=R;this.T=[];this.q=rnd(.229);this.o=[0,0,0,0,1];this.links=[];this.pool=[];this.out=[]}
  *build(N,G,graph){const I=[];for(const r of G.roads)if(r.c=='transit'&&r.sub=='tram'&&r.br!='tunnel'&&!/yard|siding|spur|crossover/.test(r.sv||'')&&r.l.length>1)I.push({r,i:I.length,l:r.l,w:3,ow:0,c:'tram',ly:0,bb:N.rb[N.ix.get(r)]});if(!I.length){this.links=[];return this}const set=new Map(I.map(q=>[q.r,q])),near=(x,y,b)=>{const o=[];for(const r of N.roads(b||[x-3,y-3,x+3,y+3],0)){const q=set.get(r);if(q)o.push(q)}return o};
    const{links}=yield*weave(I,near,{tee:1.4,weld:2.4,same:()=>true});yield;const o=[0,0,0,0,1],r=[0,0];for(const k of links){k.g=new Way(soft(k.p,40)).bends(.85);k.L=k.g.L}
    // напрям: зустрічна колія має бути ліворуч
    let n=0;for(const k of links){let v=0;for(let i=1;i<8;i++){k.g.at(k.L*i/8,0,o);const x=o[0],y=o[1],X=o[2],Y=o[3];for(const z of links){if(z==k||min(z.a.x,z.b.x)-z.L>x||max(z.a.x,z.b.x)+z.L<x||min(z.a.y,z.b.y)-z.L>y||max(z.a.y,z.b.y)+z.L<y)continue;z.g.near(x,y,r);if(r[0]>6.5||r[0]<1.8)continue;const p=z.g.at(r[1],0,[0,0,0,0,1]);if(abs(p[2]*X+p[3]*Y)<.9)continue;v+=(p[1]-y)*X-(p[0]-x)*Y>0?1:-1}}k.dir=v<0?-1:1;k.sure=abs(v)>1;if(++n%4==0)yield}
    for(const k of links){k.nx=[];const e=k.dir>0?k.b:k.a;k.g.at(k.dir>0?k.L-.2:.2,0,o);const X=o[2]*k.dir,Y=o[3]*k.dir;for(const z of e.k){if(z==k||!z.g)continue;const s=z.dir>0?z.a:z.b;if(s!=e)continue;const p=z.g.at(z.dir>0?.2:z.L-.2,0,[0,0,0,0,1]);if((p[2]*X+p[3]*Y)*z.dir>.4)k.nx.push(z)}
      // світлофори вздовж колії
      k.sg=[];if(graph)for(let s=4;s<k.L;s+=4){k.g.at(k.dir>0?s:k.L-s,0,o);for(const v of graph.sgn||[]){if(hypot(v.x-o[0],v.y-o[1])<11&&!k.sg.some(q=>q.g==v.sg)){k.sg.push({g:v.sg,s:s-7,a:abs(o[2]*v.sg.ax+o[3]*v.sg.ay)>.7?0:1})}}}k.st=[];yield}this.links=links;return this}
  region(x,y){this.fx=x;this.fy=y;const o=this.o;this.pool=[];let W=0;for(const k of this.links){if(k.L<TRAM.l+14)continue;let q=0;const n=max(2,round(k.L/40));for(let i=0;i<=n;i++){k.g.at(k.L*i/n,0,o);if(hypot(o[0]-x,o[1]-y)<this.R)q++}if(q){const w=k.L*q/(n+1);W+=w;this.pool.push([k,w])}}this.W=W;this.want=min(this.n,round(W/520+.2))}
  at(k,s,r){k.g.at(k.dir>0?s:k.L-s,0,r);r[2]*=k.dir;r[3]*=k.dir;return r}
  spawn(seen,first){for(let i=0;i<12;i++){let w=this.q()*this.W,k=null;for(const p of this.pool){w-=p[1];if(w<=0){k=p[0];break}}if(!k)continue;const s=TRAM.l+2+(k.L-TRAM.l-6)*this.q();const o=this.o,tr=[];let bad=false;for(let d=0;d<=TRAM.l+2;d+=.5){this.at(k,s-d,o);tr.push(o[0],o[1])}const x=tr[0],y=tr[1],mx=tr[52],my=tr[53];if(hypot(x-this.fx,y-this.fy)>this.R)continue;if(!first&&seen&&(seen(x,y,9)||seen(mx,my,9)||seen(tr[104],tr[105],9)))continue;for(const c of this.T)if(hypot(c.x-x,c.y-y)<75){bad=true;break}if(bad)continue;return{k,s,v:4,a:0,tr,h:0,x,y,dw:0,sv:null,br:0,sr:this.q(),w:0,age:0}}return null}
  tick(dt,t,seen,flow,graph){const T=this.T,X=this.out;X.length=0;if(!this.pool.length&&!T.length)return X;for(let i=T.length-1;i>=0;i--)if(T[i].gone)T.splice(i,1);if(!this.full){while(T.length<this.want){const c=this.spawn(null,true);if(!c)break;T.push(c)}this.full=1}else if(T.length<this.want&&(this.sp=(this.sp||0)+1)%40==0){const c=this.spawn(seen,false);if(c)T.push(c)}
    const o=this.o;for(const c of T){c.age+=dt;let v0=9.2,A=1;const v=c.v,stop=(d,tv=0)=>{d=max(.02,d-.6);const n=(v*v-tv*tv)/(2*d);if(v>tv&&n>.75)A=min(A,-n*1.05);else if(d<.5)A=min(A,-1)};
      // колія попереду: вигини, зупинки, світлофори, інші трамваї, машини на рейках
      let k=c.k,s0=c.s,D=0;const see=max(16,v*v/1.5+9);for(let g=0;g<4&&k&&D<see;g++){const f=k.dir>0,q=k.g,n=q.n;for(let i=1;i<n-1;i++){const s=f?q.c[i]:k.L-q.c[i],d=D+s-s0;if(q.vk[i]<v0&&d>-9&&d<see){if(d<=1)v0=min(v0,q.vk[i]);else stop(d,q.vk[i])}}
        for(const z of k.st){const d=D+z.s-s0;if(d>-.5&&d<see&&c.sv!=z.p){stop(d);if(d<1.6&&v<.12){c.dw+=dt;if(c.dw>z.w){c.dw=0;c.sv=z.p}}}}for(const z of k.sg){const d=D+z.s-s0;if(d>.2&&d<see&&graph){const p=(t+z.g.ph)%44,l=z.a?p>=22&&p<36:p<19;if(!l)stop(d)}}
        D+=k.L-s0;s0=0;if(!k.nx.length){if(!k.end)stop(D-1);k=null}else k=k.nw?.get(c)||k.nx[floor(c.sr*k.nx.length)%k.nx.length]}
      for(const q of T){if(q==c)continue;for(let i=0;i<q.tr.length;i+=8){const dx=q.tr[i]-c.x,dy=q.tr[i+1]-c.y,d=dx*c.ux+dy*c.uy;if(d>0&&d<see+3&&abs(dx*c.uy-dy*c.ux)<2.2){stop(d-3);break}}}
      {let k=c.k,s=c.s,hit=1e9;for(let d=.8;d<see&&hit>1e8;d+=1.4){while(k&&s+d>k.L){d-=0;s-=k.L;k=k.nx.length?k.nx[floor(c.sr*k.nx.length)%k.nx.length]:null}if(!k)break;this.at(k,s+d,o);for(const q of flow.cars){const dx=o[0]-q.x,dy=o[1]-q.y;if(dx*dx+dy*dy>64)continue;const pl=abs(o[2]*q.ux+o[3]*q.uy)>.9;if(abs(dx*q.ux+dy*q.uy)<q.T.l/2+(pl?.5:1.4)&&abs(dx*q.uy-dy*q.ux)<q.T.h+(pl?1.12:1.4)){hit=d;c.bk=q;break}}}if(hit<1e8)stop(hit-1.2,max(0,(c.bk.ux*c.ux+c.bk.uy*c.uy)*c.bk.v*.8))}
      A=min(A,v>v0?-.9:.75*(1-(v/v0)**2));c.a+=(cl(A,-3.5,.8)-c.a)*min(1,dt*3);c.v=max(0,v+c.a*dt);if(c.v<.05&&A<=0)c.v=0;c.w=c.v<.1?c.w+dt:0;c.br+=((c.a<-.4||c.v<.2?1:0)-c.br)*min(1,dt*6);
      const st=c.v*dt;c.s+=st;c.h+=st;while(c.h>=.5){c.h-=.5;this.gone=0;let s=c.s-c.h,kk=c.k;if(s>kk.L){const z=kk.nx.length?kk.nx[floor(c.sr*kk.nx.length)%kk.nx.length]:null;if(!z){s=kk.L}else{c.k=z;c.s-=kk.L;s-=kk.L;c.sr=(c.sr*7.31+.17)%1;kk=z}}this.at(kk,max(0,s),o);c.tr.unshift(o[0],o[1]);c.tr.length=min(c.tr.length,116)}
      if(c.s>c.k.L&&!c.k.nx.length){c.s=c.k.L;c.v=0}this.at(c.k,min(c.s,c.k.L),o);c.x=o[0];c.y=o[1];c.ux=o[2];c.uy=o[3];
      const seg=(q,z)=>{const p1=this.back(c,z[0]),p2=this.back(c,z[1]);let ux=p1[0]-p2[0],uy=p1[1]-p2[1];const L=hypot(ux,uy)||1;ux/=L;uy/=L;const e=z[1]-z[2];return Object.assign(c[q]??={},{x:p2[0]+ux*e,y:p2[1]+uy*e,ux,uy})};seg('f',TRAM.f);seg('m',TRAM.m);seg('b',TRAM.b);
      for(let d=0;d<TRAM.l;d+=2.3){const p=this.back(c,d+1);X.push([p[0],p[1],1.32,c.ux*c.v,c.uy*c.v])}{let k=c.k,s=c.s;for(let d=1.6;d<min(18,c.v*2.6);d+=2.4){while(k&&s+d>k.L){s-=k.L;k=k.nx.length?k.nx[floor(c.sr*k.nx.length)%k.nx.length]:null}if(!k)break;this.at(k,s+d,o);X.push([o[0],o[1],1.3,c.ux*c.v,c.uy*c.v])}}
      const m=c.m,d=hypot(m.x-this.fx,m.y-this.fy),vis=seen&&(seen(c.f.x,c.f.y,8)||seen(c.b.x,c.b.y,8)||seen(m.x,m.y,8));if(d>this.R*1.2||(d>this.R*.85||c.w>50||!c.k.nx.length&&c.s>c.k.L-3)&&c.age>5&&!vis)c.gone=1}return X}
  back(c,d){const t=c.tr,p=(d-c.h)/.5;if(p<=0){const f=c.h>0?1-d/c.h:0;return[c.x+(t[0]-c.x)*(1-f),c.y+(t[1]-c.y)*(1-f)]}const i=min(t.length/2-2,floor(p)),f=cl(p-i);return[t[i*2]+(t[i*2+2]-t[i*2])*f,t[i*2+1]+(t[i*2+3]-t[i*2+1])*f]}
}
