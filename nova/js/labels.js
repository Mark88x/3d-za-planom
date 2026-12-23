// Підписи району. Назви вулиць лежать на дорозі, номери — на дахах: це справжні пласкі літери в сцені, тому будинки й дерева їх природно закривають.
// Кожна літера — один інстанс, а все про напис (місце, напрям, вигин дороги, межі розміру, розворот) лежить у маленькій текстурі: розмір рахує відеокарта, літери самі лягають уздовж вигину.
// Заклади й зупинки — звичайні кнопки HTML: що показати, вирішується раз на кілька кадрів і з запасом на передумування, щоб підписи не блимали; місце на екрані оновлюється щокадру.
import * as T from 'three';
import * as RL from './relief.js';
import {P as TR} from './perek.js';
import {blocked} from './cam.js';
const R=Math.PI/180,cl=(x,a,b)=>Math.max(a,Math.min(b,x)),ss=(a,b,x)=>{x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x)},LAYER=5,FONT='Commissioner';
const RW={motorway:15,trunk:14,primary:12,secondary:10.5,tertiary:8.5,minor:6.5,service:4,path:4},RANK={motorway:6,trunk:6,primary:5,secondary:4,tertiary:3,minor:2,service:.6,path:.5};
const brief=n=>n.replace(/^(.*\S)\s+(вулиця|проспект|провулок|площа|бульвар|узвіз|проїзд|набережна|шосе)$/i,(m,a,k)=>k+' '+a).replace(/^вулиця\s+/i,'вул. ').replace(/^проспект\s+/i,'просп. ').replace(/^провулок\s+/i,'пров. ').replace(/^площа\s+/i,'пл. ').replace(/^бульвар\s+/i,'бульв. ').replace(/^(узвіз|проїзд|набережна|шосе)\s+(.+)$/i,(m,k,a)=>a+' '+k.toLowerCase()).trim();

// «Нова Пошта Поштомат №26611» → «Поштомат №26611»: на кнопці важливо, що це і який номер
const trim=(n,k,max)=>{const pm=/поштомат\D*(\d+)/i.exec(n);if(pm)n='Поштомат №'+pm[1];if(k.measureText(n).width<=max)return n;const m=/\s*(№\s*\d+\S*)$/.exec(n);if(!m){let a=n;while(a.length>4&&k.measureText(a+'…').width>max)a=a.slice(0,-1);const w=a.replace(/[\s\-–—,.«"(]+\S*$/,'');return(w.length>a.length*.68?w:a.trim()).replace(/[\s\-–—,.«"(]+$/,'')+'…'}let a=n.slice(0,m.index);while(a.length>6&&k.measureText(a+'… '+m[1]).width>max)a=a.slice(0,-1);return a.trim()+'… '+m[1]};
/* ---------- атлас літер ---------- */
class Glyphs{                                                           // у червоному каналі сама літера, у зеленому м'яка облямівка навколо неї
  constructor(em,weight,aniso){this.em=em;this.f=`${weight} ${em}px ${FONT},Arial,sans-serif`;this.pad=Math.round(em*.2);this.M=new Map;this.c=document.createElement('canvas');this.k=this.c.getContext('2d',{willReadFrequently:false});this.t=new T.CanvasTexture(this.c);Object.assign(this.t,{flipY:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,anisotropy:aniso,colorSpace:T.NoColorSpace});this.k.font=this.f;this.W=new Map}
  need(chars){let add=false;for(const c of chars)if(c!=' '&&!this.M.has(c)){this.M.set(c,null);add=true}if(add)this.paint()}
  paint(){const{em,pad,k,c}=this,h=Math.ceil(em*1.22)+pad*2,W=em>50?1024:512;k.font=this.f;let x=0,y=0;const L=[...this.M.keys()].map(ch=>{const m=k.measureText(ch),l=Math.max(0,m.actualBoundingBoxLeft),w=Math.ceil(l+Math.max(m.width,m.actualBoundingBoxRight))+pad*2;if(x+w>W){x=0;y+=h}const o={ch,x,y,w,l,m:m.width};x+=w+1;return o});
    const H=2**Math.ceil(Math.log2(y+h));if(c.width!=W||c.height!=H){c.width=W;c.height=H;this.t.dispose();this.rev=(this.rev||0)+1}k.globalCompositeOperation='source-over';k.fillStyle='#000';k.fillRect(0,0,W,H);k.font=this.f;k.textBaseline='alphabetic';k.lineJoin='round';this.base=pad+em*.98;
    k.globalCompositeOperation='lighter';for(const o of L){const X=o.x+pad+o.l,Y=o.y+this.base;k.save();k.beginPath();k.rect(o.x,o.y,o.w,h);k.clip();k.shadowColor='#0f0';k.shadowBlur=em*.13;k.shadowOffsetX=4000;k.strokeStyle=k.fillStyle='#0f0';k.lineWidth=em*.15;k.strokeText(o.ch,X-4000,Y);k.shadowBlur=em*.05;k.strokeText(o.ch,X-4000,Y);k.restore();k.fillStyle='#f00';k.fillText(o.ch,X,Y);
      this.rev=(this.rev||0);this.M.set(o.ch,{u:[o.x/W,o.y/H,o.w/W,h/H],l:(o.l+pad)/em,hw:o.w/em/2,hh:h/em/2})}
    // середина рядка по висоті: трохи нижче за половину великої літери, тоді напис зорово стоїть рівно посередині дороги
    this.dy=(this.base-h/2)/em-.33;this.t.needsUpdate=true}
  run(s,sp=0){const k=this.k,o=[];k.font=this.f;let pre='';for(const c of s){const x=k.measureText(pre+c).width/this.em-this.wd(c)+sp*o.length;if(c!=' ')o.push([c,x]);else o.push(null);pre+=c}const len=k.measureText(s).width/this.em+sp*(s.length-1);return{len,L:o.filter(Boolean)}}
  wd(c){let w=this.W.get(c);if(w===undefined)this.W.set(c,w=this.k.measureText(c).width/this.em);return w}
}

/* ---------- шар пласких написів ---------- */
const VS=RL.GL+RL.GB+`attribute vec4 gp,gu;attribute vec2 gi;uniform highp sampler2D tL;uniform float vh,px0,px1,fd,nr;uniform vec3 fc,fg;varying vec2 vu;varying float va,vk,vt;
void main(){int i=int(gi.x+.5);vec4 a=texelFetch(tL,ivec2(i,0),0),b=texelFetch(tL,ivec2(i,1),0),c=texelFetch(tL,ivec2(i,2),0);vk=gi.y;vt=c.z;vu=gu.xy+gu.zw*vec2(position.x,1.-position.y);va=0.;

#ifdef GR
b.z+=rl(vec2(a.x,-a.y));
#endif
vec4 m=viewMatrix*vec4(a.x,b.z,-a.y,1.);float dep=-m.z,k=2.*dep/(projectionMatrix[1][1]*vh),tl=1.-abs(viewMatrix[1][2]);float em=clamp(mix(px0,px1,tl)*k,b.w,b.x);
if(c.y<.01||dep<2.){gl_Position=vec4(2.,2.,2.,1.);return;}
va=c.y*smoothstep(8.2,10.4,em/k)*(1.-smoothstep(b.y,b.y*1.13+.01,em))*(1.-smoothstep(fd*.72,fd,dep))*smoothstep(.1,.17,(cameraPosition.y-b.z)/distance(cameraPosition,vec3(a.x,b.z,-a.y)));if(nr>0.)va*=1.-smoothstep(nr*.8,nr,distance(a.xy,fc.xy));va*=fc.z*pow(1.-(fg.x>0.?1.-exp(-fg.x*fg.x*dep*dep):smoothstep(fg.y,fg.z,dep)),.8);if(va<.004){gl_Position=vec4(2.,2.,2.,1.);return;}
float s=c.x*gp.x*em,q=a.w,h=q*s,th=a.z+h;vec2 T=vec2(cos(a.z),sin(a.z)),N=vec2(-T.y,T.x),p=a.xy+(abs(h)<1e-3?T*s+N*(h*s*.5):T*(sin(h)/q)+N*((1.-cos(h))/q));vec2 t=vec2(cos(th),sin(th))*c.x,n=vec2(-t.y,t.x);
p+=(t*(position.x-.5)*2.*gp.z+n*((position.y-.5)*2.*gp.w+gp.y))*em;
#ifdef GR
gl_Position=rlB(viewMatrix*vec4(p.x,rl(vec2(p.x,-p.y)),-p.y,1.));
#else
gl_Position=projectionMatrix*viewMatrix*vec4(p.x,b.z,-p.y,1.);
#endif
}`;
// без TONE_MAPPING малюємо в лінійний буфер постобробки: там змішування інше, літери товщали б, а облямівка блідла, тому прозорість підправлено
const FS=`uniform sampler2D tG;uniform float gain,halo,op,bias;uniform vec3 ink,hal,hot;varying vec2 vu;varying float va,vk,vt;
void main(){vec4 g=texture2D(tG,vu,bias);float a=vk>.5?g.r:clamp(g.g*1.35,0.,1.)*halo;a*=va*op;if(a<.004)discard;
#ifndef TONE_MAPPING
a=vk>.5?pow(a,1.65):1.-pow(1.-a,2.1);
#endif
gl_FragColor=vec4((vk>.5?mix(ink,hot,vt):hal)*gain,a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
class Flat{
  constructor(scene,gl,o){this.gl=gl;this.s=scene;this.L=[];
    const g=this.g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([0,0,0,1,0,0,1,1,0,0,1,0],3));g.setIndex([0,1,2,0,2,3]);g.instanceCount=0;
    const v=x=>({value:x}),m=this.m=new T.ShaderMaterial({vertexShader:VS,fragmentShader:FS,side:T.DoubleSide,depthWrite:false,transparent:!!o.depth,defines:o.depth?{}:{GR:1},blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
      uniforms:{...RL.U,tL:v(null),tG:v(gl.t),vh:v(800),px0:v(o.px[0]),px1:v(o.px[1]),fd:v(2000),nr:v(o.near||0),fc:v(new T.Vector3(0,0,1)),fg:v(new T.Vector3(0,1e6,2e6)),gain:v(1),halo:v(o.halo),op:v(o.op),bias:v(-.6),ink:v(new T.Color(1,1,1)),hal:v(new T.Color('#1b1a18')),hot:v(new T.Color('#ffc65a'))}});
    if(o.depth){m.polygonOffset=true;m.polygonOffsetFactor=-2;m.polygonOffsetUnits=-4}
    const M=this.M=new T.Mesh(g,m);M.frustumCulled=false;M.renderOrder=o.order;M.layers.set(LAYER);M.visible=false;M.matrixAutoUpdate=false;M.raycast=()=>{};scene.add(M)}
  // написи: {x,y,a — кут, k — кривина, max, hide, z, min, g — {len,L} від Glyphs.run}. Спершу всі облямівки, потім усі літери: інакше облямівка сусіда лягла б на літеру
  fill(L){const j=this.load(L);while(!j.next().done);}
  *load(L){const old=new Map(this.L.map(l=>[l.key,l]));let n=0;for(const l of L)n+=l.g.L.length;const P=new Float32Array(n*8),U=new Float32Array(n*8),I=new Float32Array(n*4),N=Math.max(1,L.length),D=new Float32Array(N*12),dy=this.gl.dy;let q=0,w=0;yield;
    for(let p=0;p<2;p++)for(let i=0;i<L.length;i++){const g=L[i].g,h=g.len/2;for(let j=0;j<g.L.length;j++){const e=this.gl.M.get(g.L[j][0]),u=e.u,k=q*4;P[k]=g.L[j][1]-h-e.l+e.hw;P[k+1]=dy;P[k+2]=e.hw;P[k+3]=e.hh;U[k]=u[0];U[k+1]=u[1];U[k+2]=u[2];U[k+3]=u[3];I[q*2]=i;I[q*2+1]=p;q++}if(!(++w%40))yield}
    L.forEach((l,i)=>{const o=old.get(l.key);l.f=o?o.f:0;l.v=o?o.v:0;l.hot=0;l.tg=0;l.to=undefined;if(o&&l.sq)l.a=o.a;D[i*4]=l.x;D[i*4+1]=l.y;D[i*4+2]=l.a;D[i*4+3]=l.k||0;const k=(N+i)*4;D[k]=l.max;D[k+1]=l.hide;D[k+2]=l.z||0;D[k+3]=l.min});this.L=L;this.D=D;this.act=new Set;this.gr=this.gl.rev;
    const g=this.g;for(const[k,a,s]of[['gp',P,4],['gu',U,4],['gi',I,2]])g.setAttribute(k,new T.InstancedBufferAttribute(a,s));g.instanceCount=n*2;g._maxInstanceCount=undefined;
    this.t?.dispose();this.t=new T.DataTexture(D,N,3,T.RGBAFormat,T.FloatType);this.m.uniforms.tL.value=this.t;this.N=N;this.dirty=true;this.M.visible=n>0}
  put(i){const l=this.L[i],k=(this.N*2+i)*4,D=this.D;if(D[k]!=l.f||D[k+1]!=l.v||D[k+2]!=l.hot){D[k]=l.f;D[k+1]=l.v;D[k+2]=l.hot;this.dirty=true}}
  flush(){if(this.dirty){this.t.needsUpdate=true;this.dirty=false}}
}

/* ---------- де на вулиці написати назву ---------- */
function hits(a,b,em){                                                  // чи накладаються два повернуті прямокутники при розмірі літер em
  const A=[a,Math.min(em,a.max)],B=[b,Math.min(em,b.max)],q=[A,B].map(([l,e])=>[l.x,l.y,Math.cos(l.a),Math.sin(l.a),l.g.len*e/2+e*.5,e*.72]),dx=q[1][0]-q[0][0],dy=q[1][1]-q[0][1];
  if(Math.hypot(dx,dy)>q[0][4]+q[1][4]+2)return false;for(const s of q)for(const[ux,uy]of[[s[2],s[3]],[-s[3],s[2]]]){let r=0;for(const t of q)r+=t[4]*Math.abs(t[2]*ux+t[3]*uy)+t[5]*Math.abs(t[3]*ux-t[2]*uy);if(Math.abs(dx*ux+dy*uy)>r)return false}return true}
const SC=[1.4,2,2.8,3.8,5,6.6,8.6,11,14,18];
function*plan(G,gl,cx,cy,rad){
  const cell=new Map(),put=(x,y,o)=>{const k=Math.floor(x/24)+','+Math.floor(y/24);(cell.get(k)||cell.set(k,[]).get(k)).push(o)};let n=0;
  for(const r of G.roads){const w=r.w||RW[r.c]||6;if(w<6||r.c=='rail'||r.c=='transit'||r.br)continue;for(let i=1;i<r.l.length;i++){const a=r.l[i-1],b=r.l[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.5||Math.hypot(a[0]-cx,a[1]-cy)>rad+300)continue;const o=[a,b,(b[0]-a[0])/L,(b[1]-a[1])/L,L];for(let t=0;t<=L+11;t+=12)put(a[0]+o[2]*Math.min(t,L),a[1]+o[3]*Math.min(t,L),o);if(!(++n%60))yield}}
  const cross=(x,y,ux,uy)=>{const I=Math.floor(x/24),J=Math.floor(y/24);for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const s of cell.get((I+i)+','+(J+j))||[]){if(Math.abs(s[2]*ux+s[3]*uy)>.88)continue;const t=cl((x-s[0][0])*s[2]+(y-s[0][1])*s[3],0,s[4]);if(Math.hypot(s[0][0]+s[2]*t-x,s[0][1]+s[3]*t-y)<5)return true}return false};
  const out=[],same=new Map(),S=[];
  for(const s of G.streets||[]){if(!RANK[s.c]||s.l.length<2||/^\d+\s*ряд/i.test(s.n))continue;let near=false;for(const p of s.l)if(Math.hypot(p[0]-cx,p[1]-cy)<rad){near=true;break}if(near)S.push(s)}
  S.sort((a,b)=>RANK[b.c]-RANK[a.c]||(b.L||0)-(a.L||0));
  for(const s of S){yield;const txt=brief(s.n);gl.need(txt);const g=gl.run(txt,.035),l=s.l,cum=[0],w=RW[s.c]||6.5;for(let i=1;i<l.length;i++)cum.push(cum[i-1]+Math.hypot(l[i][0]-l[i-1][0],l[i][1]-l[i-1][1]));const Lg=cum[cum.length-1];if(Lg<Math.max(26,g.len*1.7))continue;
    let sg=1;const at=t=>{t=cl(t,0,Lg);while(sg>1&&cum[sg-1]>t)sg--;while(sg<cum.length-1&&cum[sg]<t)sg++;const a=l[sg-1],b=l[sg],k=(t-cum[sg-1])/(cum[sg]-cum[sg-1]||1);return[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k]};
    const st=Lg>900?14:9,J=[],m=Math.floor(Lg/6);for(let i=0;i<=m;i++){const p=at(i*6),q=at(i*6+3),o=at(i*6-3),d=Math.hypot(q[0]-o[0],q[1]-o[1])||1;if(cross(p[0],p[1],(q[0]-o[0])/d,(q[1]-o[1])/d))J.push(i*6);if(!(i%30))yield}
    const C=[];for(let t=Math.min(Lg/2,g.len*.85);t<=Lg-Math.min(Lg/2,g.len*.85);t+=st){const c=at(t);if(Math.hypot(c[0]-cx,c[1]-cy)>rad)continue;
      let j=1e9;for(const q of J)j=Math.min(j,Math.abs(q-t));let r=0,A=0,K=0;                        // найдовший відрізок, де дорога йде рівною дугою
      for(const h of[7,11,16,23,32,44,60,82,110]){if(t-h<-h*.12||t+h>Lg+h*.12)break;const a=at(t-h),b=at(t+h),a2=at(t-h/2),b2=at(t+h/2),dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy)||1,ux=dx/L,uy=dy/L,e=p=>(p[0]-c[0])*-uy+(p[1]-c[1])*ux,k=(e(a)+e(b))/(h*h),sl=(e(b)-e(a))/(2*h);if(Math.abs(k)*h>.55)break;const f=(s,p)=>Math.abs(e(p)-(k*s*s/2+sl*s));if(Math.max(f(-h,a),f(h,b),f(-h/2,a2),f(h/2,b2))>.7+w*.09)break;r=h;A=Math.atan2(uy,ux);K=k}
      if(r)C.push({t,c,r,j,A,K})}
    yield;const nd=g.len*2.6,lo=g.len*.75;let cnt=0;const sc=q=>Math.min(1.25,q.r/nd)*2+Math.min(1.15,q.j/nd)*1.6-Math.abs(q.K)*q.r*.5;const D=same.get(s.n)||same.set(s.n,[]).get(s.n);
    C.sort((a,b)=>sc(b)-sc(a));for(const q of C){if(q.r<lo)continue;if(D.some(p=>Math.hypot(p[0]-q.c[0],p[1]-q.c[1])<225))continue;D.push(q.c);const mx=Math.min(w*1.3+2.2,q.r*2.1/g.len);if(mx<1.5)continue;
      out.push({key:s.n+'|'+Math.round(q.c[0]/3)+'|'+Math.round(q.c[1]/3),n:s.n,s,x:q.c[0],y:q.c[1],a:q.A,k:q.K,g,max:mx,min:Math.min(1.5,mx),w,pr:RANK[s.c]*10+(cnt?0:6)+Math.min(3,sc(q))-cnt*.3-(cnt?0:Math.min(5,Math.hypot(q.c[0]-cx,q.c[1]-cy)/400))});cnt++}}
  out.sort((a,b)=>b.pr-a.pr);const grid=new Map(),keep=[];                // за важливістю: кожен напис росте, доки не зачепить важливішого
  for(const l of out){const X=Math.floor(l.x/160),Y=Math.floor(l.y/160),N=[];for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)N.push(...grid.get((X+i)+','+(Y+j))||[]);let h=0;for(const e of SC){if(N.some(q=>q.hide>=e&&hits(l,q,e)))break;h=e;if(e>l.max){h=99;break}}if(h<2)continue;l.hide=h;keep.push(l);(grid.get(X+','+Y)||grid.set(X+','+Y,[]).get(X+','+Y)).push(l);yield}
  return keep}
function*numbers(G,gl,cx,cy,rad,top){
  const by=new Map();for(const q of G.nums||[]){if(Math.abs(q.x-cx)>rad||Math.abs(q.y-cy)>rad)continue;const b=G.inside(q.x,q.y);if(b)(by.get(b)||by.set(b,[]).get(b)).push(q);if(by.size%25==24)yield}
  const o=[];for(const[b,N]of by){yield;const r=b.r[0];let ax=1,ay=0,B=0,mx=0,my=0,s=0;for(let i=0;i<r.length;i++){const p=r[i],q=r[(i+1)%r.length],L=Math.hypot(q[0]-p[0],q[1]-p[1]),k=p[0]*q[1]-q[0]*p[1];mx+=(p[0]+q[0])*k;my+=(p[1]+q[1])*k;s+=k;if(L>B){B=L;ax=(q[0]-p[0])/L;ay=(q[1]-p[1])/L}}
    const c=Math.abs(s)>1?[mx/s/3,my/s/3]:[(b.bb[0]+b.bb[2])/2,(b.bb[1]+b.bb[3])/2],own=(x,y)=>G.inside(x,y)==b,seen=new Set();
    for(const q of N){const t=q.t.replace(/\s+/g,'');if(t.length>7||seen.has(t))continue;seen.add(t);let P=null;if(N.length==1&&own(...c))P=c;else for(const e of[.5,.35,.2,.7,0]){const x=q.x+(c[0]-q.x)*e*(N.length>1?.5:1),y=q.y+(c[1]-q.y)*e*(N.length>1?.5:1);if(own(x,y)){P=[x,y];break}}if(!P)P=[q.x,q.y];
      const room=(ux,uy)=>{let m=0;for(const d of[-1,1]){let k=1;while(k<14&&own(P[0]+ux*k*d,P[1]+uy*k*d))k++;m+=k-1}return m},A=room(ax,ay),C=room(-ay,ax);gl.need(t);const g=gl.run(t,.02),em=Math.min(7,Math.max(A,C)*.82/g.len,Math.min(A,C)*.8);if(em<1.1)continue;
      const z=Math.max(RL.base(b)+(b.H||b.h),top(P[0],P[1])||-1e9)+(b.k=='house'?.9:0)+.35;o.push({key:t+'|'+Math.round(P[0])+'|'+Math.round(P[1]),x:P[0],y:P[1],a:Math.atan2(ay,ax),A0:Math.atan2(ay,ax),sq:Math.min(A,C)*.86>g.len*em,k:0,g,max:em,min:Math.min(1.1,em),hide:99,z})}}
  return o}

/* ---------- кнопки ---------- */
const CSS=`.lb{position:absolute;left:0;top:0;width:0;height:0;margin:0;padding:0;border:0;background:none;color:var(--i,#2a2722);font:500 15px/1 Commissioner,system-ui,sans-serif;opacity:0;transition:opacity .24s;will-change:transform;pointer-events:none;cursor:pointer;touch-action:inherit;-webkit-tap-highlight-color:transparent;outline:0}
.lb.on{opacity:1;pointer-events:auto}.lb .st{position:absolute;left:-.5px;bottom:0;width:1px;height:100px;background:var(--w,#fffdf9);box-shadow:0 0 0 .5px rgba(42,39,34,.28);transform-origin:50% 100%;transform:scaleY(calc(var(--h)/100));transition:transform .28s cubic-bezier(.2,.7,.2,1);pointer-events:none}.lb .st::after{content:"";position:absolute;left:-2px;bottom:0;width:5px;height:5px;background:var(--i,#2a2722);border-radius:50%;transform:translateY(50%) scaleY(calc(100/var(--h)))}
.lb .bx{position:absolute;left:0;bottom:0;display:flex;align-items:center;gap:7px;height:30px;padding:0 10px 0 7px;background:var(--w,#fffdf9);white-space:nowrap;transform:translate(calc(-50% + var(--x)*1px),calc(var(--h)*-1px));transition:transform .28s cubic-bezier(.2,.7,.2,1),background-color .15s,color .15s;box-shadow:0 0 0 1px rgba(42,39,34,.13)}.lb .bx::before{content:"";position:absolute;inset:-5px 0}
.lb svg{width:18px;height:18px;flex:none;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}.lb .nm{overflow:hidden;text-overflow:ellipsis;max-width:var(--mw,190px);font-weight:500;padding:3px 0}.lb .mn{font-size:14px;font-weight:400;color:var(--t,#6d6458);transition:color .15s}
@media(hover:hover){.lb:hover{z-index:9!important}.lb:hover .bx{background:var(--i,#2a2722);color:var(--w,#fffdf9)}.lb:hover .mn{color:var(--l,#d8d0c3)}}.lb:focus-visible .bx{outline:2px solid var(--i,#2a2722);outline-offset:2px}.lb.sel .bx{background:var(--i,#2a2722);color:var(--w,#fffdf9)}.lb.sel .mn{color:var(--l,#d8d0c3)}.lb.sel .st{background:var(--i,#2a2722)}
.lb.me .bx,.lb.me:hover .bx{background:#eda11a;color:#2a2722;padding-left:9px}.lb.me .st{background:#eda11a}.lb.me .st::after{background:#eda11a;box-shadow:0 0 0 1.5px #fffdf9}.lb.sm .bx::before{inset:-6px -2px}.lb.mv .st,.lb.mv .bx{transition:background-color .15s,color .15s}@media(prefers-reduced-motion:reduce){.lb,.lb .st,.lb .bx{transition:none}}`;
const HM='M4 11.500 12 5l8 6.500M6.500 10v9h11v-9M10.500 19v-5h3v5',PIN='M12 21c4-5 6-8 6-11a6 6 0 1 0-12 0c0 3 2 6 6 11zM12 12.200a2.200 2.200 0 1 0 0-4.400 2.200 2.200 0 0 0 0 4.400z';

// що людина шукає щодня
const DAILY={market:1,metro:1,post:1,pharm:.95,bus:.9,tram:.9,school:.9,kinder:.9,parcel:.8,mall:.85,hosp:.8,rail:.8,grocery:.75,park:.75,bank:.6,uni:.6,bazaar:.6,sport:.5,cafe:.5,play:.45,church:.4,fuel:.4,culture:.4};

export class Labels{
  constructor(world,cam,el,o={}){
    this.w=world;this.cam=cam;this.el=el;this.small=!!o.small;this.on={};this._v=true;this.max=o.max||(this.small?7:14);this.gain=1;this.G=null;this.near=[];this.places=[];this.sel=null;this.h=null;this.shown=new Map;this.it=new Map;this.cat=new Map;this.ph=0;this.job=null;this.nj=null;this.sc=[1e9,0];this.nc=[1e9,0];this.o3=[0,0,0];this.ms=0;this.need={};
    if(!document.getElementById('lb-css')){const s=document.createElement('style');s.id='lb-css';s.textContent=CSS;document.head.append(s)}
    if(getComputedStyle(el).position=='static')el.style.position='absolute';el.style.pointerEvents='none';el.style.setProperty('--mw',(this.small?146:210)+'px');
    for(const t of['click'])el.addEventListener(t,e=>{const b=e.target.closest('.lb');if(!b||cam.dragged&&e.detail)return;e.stopPropagation();const k=b._k;if(k=='home'){if(this.on.home)this.on.home();else cam.home(cam.calm?0:1100)}else{const i=this.it.get(k);i&&this.on.pick?.(i.it)}});
    this.k=document.createElement('canvas').getContext('2d');world.orb.layers.enable(LAYER);
    import('./poi.js').then(m=>{for(const c of m.CAT||[])this.cat.set(c.id,c);this.icons()}).catch(()=>{});
    const f=t=>Promise.all([document.fonts.load(`500 40px ${FONT}`,t),document.fonts.load(`600 40px ${FONT}`,t)]).catch(()=>{}),wait=new Promise(r=>setTimeout(r,3500));
    this.ready=Promise.race([Promise.all([f('Вулиця їєґ'),f('Street 123')]),wait]).then(()=>{const an=Math.min(16,world.r?.capabilities?.getMaxAnisotropy?.()||8),em=this.small?48:72;this.gs=new Glyphs(em,600,an);this.gn=new Glyphs(this.small?40:56,600,an);
      this.gs.need('АБВГҐДЕЄЖЗИІЇЙКЛМНОПРСТУФХЦЧШЩЬЮЯабвгґдеєжзиіїйклмнопрстуфхцчшщьюя0123456789.,-—’\'"№«»()/');this.gn.need('0123456789АБВГДЕКНабвгдекн/-');
      this.fs=new Flat(world.s,this.gs,{px:[14.5,19],halo:.62,op:.97,order:-5});this.fn=new Flat(world.s,this.gn,{px:[17,21],halo:.6,op:.9,order:3,depth:true,near:250});this.ok=true});
  }
  get visible(){return this._v}  set visible(v){this._v=!!v;this.el.style.visibility=v?'':'hidden';if(this.ok)this.vis()}
  vis(){this.fs.M.visible=this._v&&this.fs.g.instanceCount>0;this.fn.M.visible=this._v&&this.fn.g.instanceCount>0}
  set(o){
    if(o.G!==undefined){const nw=o.G!=this.G;this.G=o.G;this.cam.G=o.G;if(nw){this.sc=this.nc=[1e9,0];this.job=this.nj=null;if(this.ok){this.fs.fill([]);this.fn.fill([])}for(const k of[...this.shown.keys()])this.bye(k,true)}this.need.s=this.need.n=true}
    if('walk'in o)this.walk=o.walk;if('home'in o)this.h=o.home;if('near'in o)this.near=o.near||[];if('places'in o)this.places=o.places||[];if('sel'in o)this.sel=o.sel||null;
    if('walk'in o||'near'in o||'places'in o||'G'in o||'sel'in o)this.stock();if('home'in o)this.hz=undefined;this.ph=0;this.quick=3}

  /* ---------- що можна підписати ---------- */
  stock(){                                                               // near несе хвилини й шлях, places — усе решта; той самий заклад з обох списків зводиться за id
    const old=this.it,M=this.it=new Map;
    const add=(it,pri)=>{const k=String(it.id??it.name+it.x);const a=M.get(k);if(a){if(pri>a.pri)a.pri=pri;return a}const o=old.get(k),q={k,it,pri,x:it.x,y:it.y,b:it.b||null,occ:o?o.occ:0,osee:o?o.osee:-1};M.set(k,q);return q};
    // найближчі за категоріями йдуть першими, щоденне (супермаркет, пошта, зупинка, школа) поперед решти; у rank менше число означає важливіше
    this.near.forEach(c=>{if(!this.cat.has(c.id))this.cat.set(c.id,c);const w=DAILY[c.id]??.3;c.list.slice(0,14).forEach((it,j)=>add(it,(j?j<3?250+190*w-j*40:210-j*4+60*w:600+420*w-Math.min(20,it.min||0)*9)-(it.own===false?70:0)))});
    for(const p of this.places)add(p,40+90*(DAILY[p.cat]??.3)+70*(1-Math.min(99,p.rank??50)/99));
    if(this.sel){const k=String(this.sel.id??this.sel.name+this.sel.x),a=M.get(k)||add(this.sel,0);a.it=this.sel;a.pri=1e5;this.sk=k}else this.sk=null;
    for(const[k,s]of this.shown)if(k!='home'){const q=M.get(k);if(q)this.text(s,q);else this.bye(k)}}
  icons(){for(const[k,s]of this.shown)if(k!='home'&&!s.ic){const q=this.it.get(k);if(q){s.e.remove();this.shown.delete(k)}}}
  mins(q){const i=q.it;if(i.min!==undefined)return i.min;if(q.mn!==undefined&&q.mw==this.walk)return q.mn;q.mw=this.walk;q.mn=null;try{const r=this.walk?.to?.(i.x,i.y,i.b);if(r&&r.min!==undefined&&r.ok!==false)q.mn=r.min}catch(e){}return q.mn}
  wide(n,m){const c=this.k,mx=this.small?146:210;c.font=`500 15px ${FONT},sans-serif`;let w=Math.min(mx,c.measureText(trim(n,c,mx)).width);if(m){c.font=`400 14px ${FONT},sans-serif`;w+=7+c.measureText(m).width}return w+42}

  /* ---------- кадр ---------- */
  draw(w,h){
    if(!this._v||!this.ok&&!this.h)return;const t0=performance.now(),dt=Math.min(.1,(t0-(this.tp||t0))/1000);this.tp=t0;const v=this.cam.v;if(w){this.W=w;this.H=h}
    const odd=(this.fr=(this.fr||0)+1)&1&&(this.job||this.nj)&&!this.quick;this.wait=(this.job||this.nj)&&!this.quick&&!odd;   // важке по черзі: кадр на назви вулиць, кадр на вибір закладів
    if(this.ok&&this.G){if(!odd)this.plans(v,t0);this.flat(v,dt)}
    this.html(v,t0);this.ms=this.ms*.95+(performance.now()-t0)*.05;this.pk=Math.max((this.pk||0)*.995,performance.now()-t0)}
  plans(v,t0){                                                           // місця для написів рахуються порціями по 1 мс, старі висять, доки нові не готові
    if(!this.job&&(this.need.s||Math.hypot(v.x-this.sc[0],v.y-this.sc[1])>650)){this.need.s=false;this.sc=[v.x,v.y];this.job=plan(this.G,this.gs,v.x,v.y,1900)}
    if(!this.nj&&!this.job&&v.d<470&&(this.need.n||Math.hypot(v.x-this.nc[0],v.y-this.nc[1])>95)){this.need.n=false;this.nc=[v.x,v.y];this.nj=numbers(this.G,this.gn,v.x,v.y,370,(x,y)=>this.w.top?this.w.top(x,y):0)}
    for(const[k,f]of[['job','fs'],['nj','fn']]){const j=this[k],F=this[f];if(!j){if(F.L.length&&F.gr!=F.gl.rev&&!this.cam.moving)F.fill(F.L);continue}const lim=this.quick&&!this.cam.moving?5:.6;let r;do r=j.next();while(!r.done&&performance.now()-t0<lim);
      if(r.done){if(r.value)this[k]=F.load(r.value);else{this[k]=null;this.turn(F,0,k=='nj');this.vis();if(k=='job'&&this.quick)this.quick--}}break}}
  flat(v,dt){
    const e=this.w.r?.toneMappingExposure||1,nt=this.w.U?.nt?.value||0;for(const f of[this.fs,this.fn]){const u=f.m.uniforms;u.vh.value=this.H||800;const F=this.w.s.fog;if(F)F.isFogExp2?u.fg.value.set(F.density,0,1):u.fg.value.set(0,F.near,F.far);u.gain.value=this.gain*(2.6-.9*nt)/e;u.fd.value=f==this.fs?Math.min(v.d*2.4+420,2700):620}
    this.fn.m.uniforms.fc.value.set(v.x,v.y,1-ss(300,360,v.d));this.fs.m.uniforms.fc.value.set(v.x,v.y,1);this.turn(this.fs,dt);if(v.d<370)this.turn(this.fn,dt,true)}
  turn(f,dt,num){                                                        // розворот до читача: напис гасне, перевертається й з'являється; з запасом, щоб не метушився на межі. Щокадру чверть написів, а ті, що міняються, усі
    const{x,y,d,az}=this.cam.v,te=this.cam.te,L=f.L,A=f.act??=new Set,key=x+az*7+te*31+d*3+y*13;if(!dt||f.key!=key){f.key=key;f.left=4}else if(f.left>0)f.left--;if(!f.left&&!A.size)return;
    const a=az*R,t=te*R,s=Math.sin(t),c=Math.cos(t),sa=Math.sin(a),ca=Math.cos(a),Z=d*c+(this.cam.z0||0),X0=x-sa*d*s,Y0=y-ca*d*s,ph=f.ph=((f.ph||0)+1)&3,st=dt?4:1,D=f.D;
    for(let i=dt?ph:0;i<L.length;i+=st){const l=L[i],X=l.x-X0,Y=l.y-Y0,w=(X*sa+Y*ca)*s+(Z-(l.z??(l.gz??=RL.h(l.x,l.y))))*c;if(!l.f||w>0||!dt){const r=X*ca-Y*sa,ux=Math.cos(l.a),uy=Math.sin(l.a),dr=ux*ca-uy*sa,dw=(ux*sa+uy*ca)*s,q=(dr*Math.abs(w)-r*dw)/(Math.abs(w)||1);
        if(num&&l.sq){const qa=k=>Math.cos(k)*ca-Math.sin(k)*sa,b0=qa(l.a);if(!l.f||b0<.6){let b=l.a,m=-2;for(let k=0;k<4;k++){const e=l.A0+k*Math.PI/2,z=qa(e);if(z>m){m=z;b=e}}if(!l.f){l.a=b;l.f=1;D[i*4+2]=b;f.dirty=true}else if(m>b0+.12)l.to=b}}
        else{const g=q>=0?1:-1;if(!l.f)l.f=g;else if(g!=l.f&&Math.abs(q)>.13)l.tg=g;else if(g==l.f)l.tg=0}}
      if(l.tg||l.to!==undefined||l.v<1)A.add(i);if(!dt)f.put(i)}
    if(dt)for(const i of A){const l=L[i];if(l.tg||l.to!==undefined){l.v-=dt*7;if(l.v<=0){l.v=0;if(l.tg){l.f=l.tg;l.tg=0}else{l.a=l.to;l.to=undefined;D[i*4+2]=l.a;f.dirty=true}}}else{l.v=Math.min(1,l.v+dt*4.5);if(l.v==1)A.delete(i)}f.put(i)}
    f.flush()}
  // назва вулиці під курсором: {n — повна назва, x, y, l — лінія вулиці} або null; hov(px,py) ще й підсвічує її
  street(px,py){if(!this.ok||!this._v)return null;const g=this.cam.ground(px,py);if(!g)return null;const c=this.cam,tn=c.tn;let best=null,bd=1e9;for(const l of this.fs.L){const dx=g[0]-l.x,dy=g[1]-l.y;if(Math.abs(dx)>130||Math.abs(dy)>130||l.v<.5)continue;const w=c.screen(l.x,l.y,0,this.o3)[2],k=2*w*tn/c.ch,tl=1-Math.cos(c.te*R),em=cl((14.5+4.5*tl)*k,l.min,l.max);if(em/k<9||em>l.hide*1.08||w>c.v.d*2.3+380)continue;
      const u=dx*Math.cos(l.a)+dy*Math.sin(l.a),q=-dx*Math.sin(l.a)+dy*Math.cos(l.a)-l.k*u*u/2;if(Math.abs(u)<l.g.len*em/2+em*.4&&Math.abs(q)<Math.max(em*.8,5*k)&&Math.abs(q)<bd){bd=Math.abs(q);best=l}}
    return best&&{n:best.n,x:best.x,y:best.y,l:best.s.l,_:best}}
  hov(px,py){const s=px===undefined?null:this.street(px,py),b=s&&s._;if(this.hl!=b){if(this.hl)this.hl.hot=0;if(b)b.hot=1;this.hl=b;this.fs?.L.length&&this.fs.L.forEach((l,i)=>this.fs.put(i));this.fs?.flush()}return s}

  /* ---------- заклади: вибір порціями, місце щокадру ---------- */
  anchor(q){const b=q.b;return b?RL.base(b)+(b.H||b.h)+(b.k=='house'?2.2:.3):RL.h(q.x,q.y)}
  html(v,t0){
    const c=this.cam,W=this.W,H=this.H;if(!W)return;if(this.h)this.homeAt(v,t0);const o=this.o3,mv=c.moving;
    if(this.wait);
    else if(this.ph==0&&(t0-(this.te||0)>(mv?160:320)||this.quick)&&this.changed(v)){this.te=t0;const L=[],R0=Math.min(1700,v.d*2.3+160),lo=v.d>900?400:v.d>450?115:0,m=this.shown,X=v.x,Y=v.y;
      for(const q of this.it.values()){const dx=q.x-X,dy=q.y-Y,D=Math.hypot(dx,dy),s=q.pri>9e4;if(!s&&(D>R0||q.pri<lo))continue;const z=this.anchor(q);c.screen(q.x,q.y,z,o);if(o[2]<8||o[0]<6||o[0]>W-6||o[1]<30||o[1]>H+4)continue;const far=o[2]/v.d;if(!s&&far>2.5)continue;L.push([q,q.pri-D/v.d*110-(far>1.5?(far-1.5)*160:0)+(m.has(q.k)?90:0),o[0],o[1],z,o[2]])}
      L.sort((a,b)=>b[1]-a[1]);L.length=Math.min(L.length,this.small?26:46);this.L=L;this.li=0;this.ph=1}
    else if(this.ph==1){const L=this.L,a=v.az*R,t=c.te*R,X=v.x-Math.sin(a)*Math.sin(t)*v.d,Y=v.y-Math.cos(a)*Math.sin(t)*v.d,Z=v.d*Math.cos(t)+(c.z0||0),st=this.stamp;let n=0;
      while(this.li<L.length){const e=L[this.li++],q=e[0];if(q.pri>9e4){q.occ=0;continue}if(q.osee!=st){const b=!!blocked(this.G,X,Y,Z,q.x,q.y,Math.max(RL.h(q.x,q.y)+3,e[4]),q.b,4.5);q.occ=b?Math.min(3,q.occ+1):0;q.osee=mv?-1:st;n++;if(performance.now()-t0>.75)break}}
      if(this.li>=L.length)this.ph=2}
    else if(this.ph==2){if(this.choose(v)!==false)this.ph=0;if(this.quick&&!this.job)this.quick--}
    for(const[k,s]of this.shown){if(k=='home')continue;if(s.out){if(t0>s.out){s.e.remove();this.shown.delete(k)}continue}const q=s.q;c.screen(q.x,q.y,s.z,o);if(o[2]<4||o[0]<-60||o[0]>W+60||o[1]<-20||o[1]>H+90){this.bye(k);continue}this.move(s,o,mv)}
    if(this.wasMv!=mv){this.wasMv=mv;for(const s of this.shown.values())s.e.classList.toggle('mv',mv)}}
  changed(v){const te=this.cam.te,k=[v.x/v.d,v.y/v.d,Math.log(v.d),v.az/57,te/57],p=this.pv;if(!p||this.quick||k.some((x,i)=>Math.abs(x-p[i])>.004)){this.pv=k;this.stamp=(this.stamp||0)+1;this.idle=0;return true}return(this.idle=(this.idle||0)+1)<4}
  move(s,o,mv){const x=mv?o[0].toFixed(1):Math.round(o[0]),y=mv?o[1].toFixed(1):Math.round(o[1]);if(s.px!=x||s.py!=y){s.px=x;s.py=y;s.e.style.transform=`translate3d(${x}px,${y}px,0)`}const lim=s.w/2-12,W=this.W,dx=Math.round(cl(cl(0,s.w/2+6-o[0],W-6-s.w/2-o[0]),-lim,lim));if(Math.abs(dx-(s.dx??1e3))>(dx?1:0)){s.dx=dx;s.e.style.setProperty('--x',dx)}}
  choose(v){
    const used=[...(this.blk?.()||[])],H=this.H,W=this.W,box=(x,y,w,h,p)=>[cl(x,w/2+6,Math.max(w/2+6,W-w/2-6))-w/2-p,y-h-30-p,cl(x,w/2+6,Math.max(w/2+6,W-w/2-6))+w/2+p,y-h+p],free=b=>!used.some(u=>b[0]<u[2]&&b[2]>u[0]&&b[1]<u[3]&&b[3]>u[1]);
    const hm=this.shown.get('home');if(hm&&!hm.out&&hm.o){used.push(box(hm.o[0],hm.o[1],hm.w,hm.h,3));used.push([hm.o[0]-6,hm.o[1]-hm.h,hm.o[0]+6,hm.o[1]+4])}
    const go=new Set,names=new Map;let n=0,born=0,wait=false;const S=this.small?[16,50]:[18,54,90];
    for(const[q,,x,y,z]of this.L||[]){if(n>=this.max)break;const s=this.shown.get(q.k),on=s&&!s.out;if(q.pri<9e4&&q.occ>=(on?3:1))continue;const nm=TR(q.it.name),same=names.get(nm);if(same&&q.pri<9e4&&same.some(p=>Math.hypot(p[0]-x,p[1]-y)<(q.it.own===false?460:190)))continue;   // «Нова пошта» тричі поруч нічого не додає
      const m=this.mins(q),mt=m!=null?m+TR(' хв'):'',w=s&&s.nm==nm&&s.mt==mt?s.w:this.wide(nm,mt);let h=0;for(const t of on?[s.h,...S.filter(k=>k!=s.h)]:S){if(y-t-30<4)continue;const b=box(x,y,w,t,on&&t==s.h?-2:5);if(b[3]<H-2+t&&free(b)&&!used.some(u=>x>u[0]-3&&x<u[2]+3&&u[1]<y&&u[3]>y-t)){h=t;break}}
      if(!h){if(q.pri<9e4)continue;h=S[0]}used.push(box(x,y,w,h,2));used.push([x-3,y-h,x+3,y+2]);go.add(q.k);n++;(names.get(nm)||names.set(nm,[]).get(nm)).push([x,y]);
      let e=s;if(!e){if(born>=(this.quick?5:3)){wait=true;continue}born++;e=this.make(q.k);this.shown.set(q.k,e)}e.q=q;e.z=z;if(e.out){e.out=0;e.e.classList.add('on')}this.text(e,q,mt,w);if(e.h!=h){e.h=h;e.e.style.setProperty('--h',h)}const zi=q.pri>9e4?6:2;if(e.zi!=zi){e.zi=zi;e.e.style.zIndex=zi}if(e.nw){this.move(e,this.cam.screen(q.x,q.y,z,this.o3),false);const d=e.e;e.nw=0;requestAnimationFrame(()=>d.classList.add('on'))}}
    if(wait)return false;const t=performance.now();for(const[k,s]of this.shown)if(k!='home'&&!go.has(k)&&!s.out){s.miss=(s.miss||0)+1;if(s.miss>1||t-s.t0>700)this.bye(k)}else s.miss=0}
  make(k){const e=document.createElement('button');e.type='button';e._k=k;e.className='lb'+(this.small?' sm':'')+(k=='home'?' me':'')+(this.cam.moving?' mv':'');e.dataset.cam='';e.innerHTML='<i class="st"></i><b class="bx"></b>';this.el.append(e);return{e,nw:1,t0:performance.now(),out:0}}
  text(s,q,mt=s.mt,w){const it=q.it,NM=TR(it.name);if(mt===undefined||w===undefined){const m=this.mins(q);mt=m!=null?m+TR(' хв'):'';w=this.wide(NM,mt)}s.w=w;const sel=q.k==this.sk;if(s.sel!=sel){s.sel=sel;s.e.classList.toggle('sel',sel)}if(s.nm==NM&&s.mt==mt)return;s.nm=NM;s.mt=mt;const c=this.cat.get(it.cat);s.ic=!!c;const d=document.createElement('div');this.k.font=`500 15px ${FONT},sans-serif`;d.textContent=trim(NM,this.k,this.small?146:210);
    s.e.lastChild.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${c?.d||PIN}"/></svg><em class="nm" style="font-style:normal">${d.innerHTML}</em>${mt?`<em class="mn" style="font-style:normal">${mt}</em>`:''}`;s.e.setAttribute('aria-label',NM+(mt?', '+mt+TR(' пішки'):''))}
  bye(k,now){const s=this.shown.get(k);if(!s)return;if(now){s.e.remove();this.shown.delete(k);return}if(s.out)return;s.out=performance.now()+260;s.e.classList.remove('on')}
  // «Ваша квартира»: ніжка тримається за вікно, а коли фасад відвернувся або його закрили — за край даху над ним
  homeAt(v,t0){let s=this.shown.get('home');const h=this.h,G=this.G,c=this.cam,o=this.ho??=[0,0,0];if(!s){s=this.make('home');s.h=20;s.w=0;s.e.style.setProperty('--h',20);s.e.style.setProperty('--x',0);s.e.style.zIndex=7;s.e.lastChild.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${HM}"/></svg><em class="nm" style="font-style:normal">${TR('Ваша квартира')}</em>`;s.e.setAttribute('aria-label',TR('Ваша квартира: повернутись до неї'));this.shown.set('home',s)}
    if(!s.w){this.k.font=`500 15px ${FONT},sans-serif`;s.w=this.k.measureText(TR('Ваша квартира')).width+46;s.fw=this.ok}else if(this.ok&&!s.fw)s.w=0;
    const a=h.az*R,nx=Math.sin(a),ny=Math.cos(a),bz=h.bz??=RL.base(G&&(G.inside(h.x-nx*1.5,h.y-ny*1.5)||G.inside(h.x-nx*3,h.y-ny*3))),wz=(h.floor-1)*3+2.9+bz;if(G&&(!this.ht||t0-this.ht>210||this.hz===undefined)){this.ht=t0;const b=G.inside(h.x-nx*1.5,h.y-ny*1.5)||G.inside(h.x-nx*3,h.y-ny*3),A=v.az*R,q=c.te*R,X=v.x-Math.sin(A)*Math.sin(q)*v.d,Y=v.y-Math.cos(A)*Math.sin(q)*v.d,Z=v.d*Math.cos(q)+(c.z0||0),face=(X-h.x)*nx+(Y-h.y)*ny>2,see=face&&!blocked(G,X,Y,Z,h.x+nx*.8,h.y+ny*.8,wz,null,4);this.roof=b?Math.max(wz,bz+(b.H||b.h)+.5):wz;s.no=(s.no||0)*(see?0:1)+(see?0:1);const to=see||s.no<2&&this.hz!==undefined&&this.hto==wz?wz:this.roof;this.hto=to;if(this.hz===undefined)this.hz=to}
    const z=this.hz??wz,e=(this.hto??wz)-z;this.hz=Math.abs(e)<.05?this.hto??wz:z+e*.16;c.screen(h.x,h.y,this.hz,o);const ok=o[2]>6&&o[0]>-40&&o[0]<this.W+40&&o[1]>34&&o[1]<this.H+20;
    if(!ok){if(!s.hid){s.hid=1;s.e.classList.remove('on')}s.o=null;return}s.o=o;if(s.hid||s.nw){s.hid=s.nw=0;const d=s.e;requestAnimationFrame(()=>d.classList.add('on'))}this.move(s,o,c.moving)}
  stats(){return{ms:+this.ms.toFixed(2),peak:+(this.pk||0).toFixed(2),streets:this.fs?.L.length||0,nums:this.fn?.L.length||0,glyphs:(this.fs?.g.instanceCount||0)+(this.fn?.g.instanceCount||0),places:this.it.size,shown:[...this.shown.values()].filter(s=>!s.out).length}}
}
