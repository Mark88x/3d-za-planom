// Камера району: рухається, як у добрих 3D-картах. Точка, за яку взялись, лишається під курсором, коліщатко наближає до курсора, перельоти йдуть дугою.
// Усе тримається на одній функції off(): де відносно центра кадру лежить точка під курсором. Тягти, масштабувати й крутити означає лише підібрати центр так,
// щоб схоплена точка лишилась на своєму місці екрана. Нахил, якого просить людина (v.tilt), і справжній (te) різні: біля будинків камера сама стає крутіше, щоб не зайти в стіну.
// При нахилі 0 кадр збігається з картою MapLibre до пікселя: mapView() і fromMap().
import * as T from 'three';
import * as RL from './relief.js';
const R=Math.PI/180,E=40075016.686,DMIN=40,DMAX=1700,TMAX=82,cl=(x,a,b)=>Math.max(a,Math.min(b,x)),ss=(a,b,x)=>{x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x)},norm=a=>(a%360+360)%360,ang=(a,b)=>((a-b+540)%360+360)%360-180,ex=(k,dt)=>1-Math.exp(-k*dt);
const tmax=d=>TMAX-14*ss(900,1700,d);                                      // здалеку майже горизонтальний погляд показав би край завантаженого району
const soft=(x,a,b,s)=>x<a?a-s*(1-Math.exp((x-a)/s)):x>b?b+s*(1-Math.exp((b-x)/s)):x;   // межа, що пружинить під пальцями
const TAP=6,TAPT=300,MAC=/Mac|iP(hone|ad)/.test(navigator.platform||'');

// чи закривають будинки пряму від a до b (x, y, висота); skip — будинок, який не рахується
const top_=b=>RL.base(b)+(b.H||b.h),LAND={land:1};   // верх будинку разом із висотою місця; LAND — промінь закрив пагорб
export function blocked(G,ax,ay,az,bx,by,bz,skip,step=3.5){
  if(!G)return false;const L=Math.hypot(ax-bx,ay-by),hm=tall(G),n=Math.min(140,Math.ceil(L/step));let last=null;
  for(let i=1;i<n;i++){const t=i/n,z=bz+(az-bz)*t;if(z>hm)return false;const x=bx+(ax-bx)*t,y=by+(ay-by)*t,b=last&&x>=last.bb[0]&&x<=last.bb[2]&&y>=last.bb[1]&&y<=last.bb[3]&&z>top_(last)?null:G.inside(x,y);if(b){last=b;if(b!=skip&&z<top_(b))return b}else if(RL.on&&z<RL.h(x,y)-.6)return LAND}
  return false}
function tall(G){if(G._hn!=G.B.length){let m=12;for(const b of G.B)m=Math.max(m,top_(b));if(RL.on)m=Math.max(m,RL.range()[1]);G._hm=m;G._hn=G.B.length}return Math.max(G._hm,0)}

// відстань від точки до контуру будинку; всередині контуру 0
function wall(r,x,y){let m=1e18,c=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const[ax,ay]=r[j],[bx,by]=r[i],dx=bx-ax,dy=by-ay,t=cl(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1),0,1),u=ax+dx*t-x,v=ay+dy*t-y,q=u*u+v*v;if(q<m)m=q;if(by>y!=ay>y&&x<(ax-bx)*(y-by)/(ay-by)+bx)c=!c}return c?0:Math.sqrt(m)}

export class Cam{
  constructor(world,el,o={}){
    this.w=world;this.el=el;this.small=!!o.small;this.calm=!!o.calm;this.on={};this.v={x:0,y:0,d:300,az:0,tilt:58};this.te=58;this.root=el.parentElement||el;this.scene=o.scene||el.closest?.('#stage')||this.root;
    this.g=null;this.ga=null;this.gt=null;this.kr=16;this.vel=[0,0];this.hist=[];this.keys=new Set;this.fl=null;this.p=null;this.tc=null;this.z0=0;this.was={};this.dragged=false;this.eager=false;this.last=[0,0,0];
    this.q=new T.Matrix4;this.ax=[new T.Vector3,new T.Vector3,new T.Vector3];this._en=true;this._full=false;
    this.pad=[0,0,0,0];this.size();if(window.ResizeObserver)new ResizeObserver(()=>{this.size();this.was.x=NaN}).observe(el);
    this.bind();this.enabled=true}
  get G(){return this._G||this.w.G||null}  set G(g){this._G=g}
  get enabled(){return this._en}  set enabled(v){v=!!v;if(this._en&&!v)this.drop();this._en=v;this.touch()}
  get full(){return this._full}  set full(v){this._full=!!v;this.touch()}
  touch(){const a=this._en&&this._full?'none':'pan-y';this.root.style.touchAction=this.el.style.touchAction=a}
  size(){this.cw=this.el.clientWidth||this.cw||1000;this.ch=this.el.clientHeight||this.ch||600}
  get tn(){return Math.tan((this.w.orb?.fov||40)*R/2)}
  get moving(){return!!(this.fl||this.p?.go||this.tc||this.g||this.ga!==null||this.gt!==null||this.vel[0]||this.vel[1]||this.keys.size)}

  /* ---------- екран ↔ земля ---------- */
  // зсув точки (px,py) на площині висоти h відносно центра кадру, метри [схід, північ]; вище обрію береться найдальша дозволена точка
  off(px,py,h=0){const{d,az}=this.v,t=this.te*R,s=Math.sin(t),c=Math.cos(t),Z=d*c,tn=this.tn;h=Math.min(h,Z*.62);const far=7*d+260+d*s,q=(Z-h)/far,nx=(px/this.cw*2-1)*tn*this.cw/this.ch,ny=Math.min((1-py/this.ch*2)*tn,(c-q*s)/(s+q*c));
    const k=(Z-h)/(c-ny*s),f=k*(s+ny*c)-d*s,r=k*nx,a=az*R;return[r*Math.cos(a)+f*Math.sin(a),f*Math.cos(a)-r*Math.sin(a)]}
  ground(px,py){const t=this.te*R,ny=(1-py/this.ch*2)*this.tn;if(Math.cos(t)-ny*Math.sin(t)<.004)return null;const o=this.off(px,py);return[this.v.x+o[0],this.v.y+o[1]]}   // точка землі під курсором або null над обрієм
  screen(x,y,z=0,o=[0,0,0]){                                                // світ → пікселі: [x, y, глибина]; глибина ≤ 0 означає «позаду»
    const{d,az}=this.v,a=az*R,t=this.te*R,s=Math.sin(t),c=Math.cos(t),X=x-this.v.x,Y=y-this.v.y,f=X*Math.sin(a)+Y*Math.cos(a)+d*s,r=X*Math.cos(a)-Y*Math.sin(a),u=z-this.z0-d*c,w=f*s-u*c,k=this.ch/2/this.tn/(w||1e-6);o[0]=this.cw/2+r*k;o[1]=this.ch/2-(f*c+u*s)*k;o[2]=w;return o}
  hit(px,py){                                                             // висота того, за що взялись: дах, стіна або земля
    const G=this.G;if(!G||!G.B||!G.B.length)return 0;const{x,y,d,az}=this.v,a=az*R,s=Math.sin(this.te*R),c=Math.cos(this.te*R),tn=this.tn,nx=(px/this.cw*2-1)*tn*this.cw/this.ch,ny=(1-py/this.ch*2)*tn,f=s+ny*c,u=-c+ny*s;if(u>-.02)return 0;
    const Z=d*c,X=x-Math.sin(a)*d*s,Y=y-Math.cos(a)*d*s,dx=f*Math.sin(a)+nx*Math.cos(a),dy=f*Math.cos(a)-nx*Math.sin(a),l=Math.hypot(dx,dy)||1e-6,hm=tall(G)-this.z0,k1=Z/-u;let k=Math.max(0,(Z-hm)/-u);const st=Math.max(1.5/l,(k1-k)/220);for(;k<k1;k+=st){const b=G.inside(X+dx*k,Y+dy*k),z=Z+u*k;if(b&&z+this.z0<top_(b))return z}return 0}
  hold(P,px,py){const o=this.off(px,py,P[2]);this.v.x=P[0]-o[0];this.v.y=P[1]-o[1]}
  grab(px,py){const h=this.hit(px,py),o=this.off(px,py,h);return[this.v.x+o[0],this.v.y+o[1],h]}

  /* ---------- жести ---------- */
  drop(){this.p=this.tc=this.g=null;this.ga=this.gt=null;this.vel=[0,0];this.keys.clear();this.hist.length=0;this.el.style.cursor=''}
  halt(){if(this.fl){const f=this.fl;this.fl=null;f.done(false)}this.vel=[0,0]}
  mine(e){return this._en&&(e.target==this.el||this.el.contains(e.target)||e.target.closest?.('[data-cam]'))}
  at(e){const r=this.el.getBoundingClientRect();return[e.clientX-r.x,e.clientY-r.y]}
  begin(){if(this.live)return;this.live=true;this.on.start?.()}
  tap(px,py,e){if(e.target!=this.el&&!this.el.contains(e.target))return;const n=performance.now(),l=this.last;if(n-l[2]<340&&Math.hypot(px-l[0],py-l[1])<24){this.last=[0,0,0];this.zoom(1/2,px,py);return}this.last=[px,py,n];this.on.tap?.(px,py,e)}
  bind(){
    const r=this.root,el=this.el,S=this.scene;r.style.userSelect=r.style.webkitUserSelect='none';
    r.addEventListener('pointerdown',e=>{if(e.pointerType=='touch'||!this.mine(e)||this.p)return;const rot=e.button==2||e.button==0&&(e.ctrlKey||e.metaKey);if(e.button!=0&&!rot)return;const[x,y]=this.at(e);this.halt();this.g=null;this.dragged=false;
      this.p={id:e.pointerId,x,y,x0:x,y0:y,t0:performance.now(),tm:0,rot,go:false};if(e.target==el)el.focus?.({preventScroll:true})});
    const move=e=>{const p=this.p;if(!p||e.pointerId!=p.id)return;const[x,y]=this.at(e);if(!p.go){if(Math.hypot(x-p.x0,y-p.y0)<TAP)return;p.go=true;this.dragged=this.eager=true;this.begin();try{r.setPointerCapture(p.id)}catch(_){}el.style.cursor='grabbing';if(p.rot){this.ga=this.v.az;this.gt=this.v.tilt;this.kr=22}else p.P=this.grab(p.x0,p.y0);this.hist.length=0;if(p.rot){p.x=x;p.y=y;return}}
      if(p.rot){this.ga+=(x-p.x)*.34;this.gt=soft(this.gt-(y-p.y)*.26,0,tmax(this.v.d),4)}p.x=x;p.y=y;p.tm=performance.now()};
    addEventListener('pointermove',move);
    const up=e=>{const p=this.p;if(!p||e.pointerId!=p.id)return;if(p.go){this.p=null;el.style.cursor='grab';if(p.rot)this.gt=cl(this.gt,0,tmax(this.v.d));else this.fling(p.tm)}else{this.p=null;if(e.type=='pointerup'&&!p.rot&&performance.now()-p.t0<TAPT)this.tap(p.x0,p.y0,e)}};
    addEventListener('pointerup',up);addEventListener('pointercancel',up);addEventListener('blur',()=>{this.keys.clear();if(this.p)this.p=null});
    r.addEventListener('contextmenu',e=>{if(this._en)e.preventDefault()});S.addEventListener('pointerleave',()=>{if(!this.p)this.eager=false});
    r.addEventListener('wheel',e=>{if(!this.mine(e))return;if(!(e.ctrlKey||e.metaKey||this._full||this.eager)){this.on.hint?.((MAC?'⌘':'Ctrl')+' + коліщатко, щоб наблизити');return}
      e.preventDefault();if(this.p?.go)return;let y=e.deltaY*(e.deltaMode==1?33:e.deltaMode==2?400:1);y=cl(y,-240,240);const[px,py]=this.at(e),pinch=e.ctrlKey&&Math.abs(y)<40&&y%1!=0;this.halt();this.near(Math.exp(y*(pinch?.011:.0021)),px,py,13)},{passive:false});
    /* пальці: торкання читаються як touch-події, бо лише так браузер дозволяє одному пальцеві гортати сторінку, а два віддати карті */
    const T0=e=>[...e.touches].slice(0,3).map(t=>this.at(t));
    const start=e=>{const L=T0(e),n=L.length;this.tc=null;
      if(n==1&&!this._full){this.one={x:L[0][0],y:L[0][1],t:performance.now(),far:false,hint:false};return}
      if(n==1){this.one={x:L[0][0],y:L[0][1],t:performance.now(),far:false};this.tc={n:1,L,l0:L,P:null,go:false};return}
      this.one=null;const[a,b]=L,mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2;this.tc={n,L,l0:L,mx,my,go:false,P:this.grab(mx,my),d:this.v.d,az:this.v.az,tilt:this.v.tilt,D:Math.hypot(b[0]-a[0],b[1]-a[1])||1,A:Math.atan2(b[1]-a[1],b[0]-a[0])/R,rot:0}};
    r.addEventListener('touchstart',e=>{if(!this.mine(e))return;if(e.touches.length==1){this.halt();this.g=null;this.dragged=false}else{if(e.cancelable)e.preventDefault();this.halt();this.dragged=true}start(e)},{passive:false});
    r.addEventListener('touchmove',e=>{if(!this.mine(e))return;const L=T0(e),o=this.one,c=this.tc;
      if(o){const dx=L[0][0]-o.x,dy=L[0][1]-o.y;if(!o.far&&Math.hypot(dx,dy)>=TAP+4)o.far=this.dragged=true;if(!this._full){if(!o.hint&&(Math.abs(dx)>14||Math.abs(dy)>40&&(this.hn??=0)<2)){o.hint=true;if(Math.abs(dy)>=Math.abs(dx))this.hn++;this.on.hint?.('Рухайте двома пальцями')}return}}
      if(!c)return;if(!e.cancelable){this.tc=null;return}e.preventDefault();c.L=L;c.tm=performance.now();
      if(!c.go){const m=Math.max(...L.map((p,i)=>Math.hypot(p[0]-c.l0[i][0],p[1]-c.l0[i][1])));if(m<(c.n==1?TAP+4:7))return;c.go=true;this.hist.length=0;this.begin();if(c.n==1)c.P=this.grab(...c.l0[0]);
        else{const a=L.map((p,i)=>[p[0]-c.l0[i][0],p[1]-c.l0[i][1]]),flat=Math.abs(c.l0[0][1]-c.l0[1][1])<Math.abs(c.l0[0][0]-c.l0[1][0])*.8;c.til=c.n>2||this._full&&flat&&a[0][1]*a[1][1]>0&&a.every(q=>Math.abs(q[1])>Math.abs(q[0])*1.6)&&Math.abs(a[0][1]-a[1][1])<8}}},{passive:false});
    const end=e=>{if(!this.one&&!this.tc)return;const o=this.one,c=this.tc,m=tmax(this.v.d);if(c?.til&&this.v.tilt!=cl(this.v.tilt,0,m)){this.gt=cl(this.v.tilt,0,m);this.kr=12}
      if(!e.touches.length){this.one=null;this.tc=null;if(o&&!o.far&&this._en&&e.type=='touchend'&&performance.now()-o.t<TAPT){if(e.target==el&&e.cancelable)e.preventDefault();this.tap(o.x,o.y,e);return}
        if(c?.go&&!c.til)this.fling(c.tm)}
      else if(this._en&&(c||e.touches.length>1)){const g=c?.go;if(e.touches.length==1&&!this._full){this.tc=null;this.one=null;if(g&&!c.til)this.fling(c.tm)}else{start(e);if(this.one)this.one.far=true}}};
    r.addEventListener('touchend',end,{passive:false});r.addEventListener('touchcancel',end);
    /* клавіші: за кодом, тому працюють і в українській розкладці */
    const K=new Set(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Equal','Minus','NumpadAdd','NumpadSubtract','KeyQ','KeyE']);
    el.addEventListener('keydown',e=>{if(!this._en||e.ctrlKey||e.metaKey||e.altKey)return;if(e.code=='Home'){e.preventDefault();this.home(this.calm?0:900);return}if(!K.has(e.code))return;e.preventDefault();this.halt2();this.keys.add(e.code);this.sh=e.shiftKey;this.begin();this.on.move?.(this.v)});
    el.addEventListener('keyup',e=>this.keys.delete(e.code));el.addEventListener('blur',()=>this.keys.clear())}
  halt2(){if(this.fl)this.halt()}
  fling(tm){const H=this.hist,n=H.length;if(this.calm||n<2||performance.now()-tm>70){this.vel=[0,0];return}const a=H[0],b=H[n-1],t=(b[2]-a[2])/1000;if(t<.012)return;let x=(b[0]-a[0])/t,y=(b[1]-a[1])/t;const s=Math.hypot(x,y),m=this.v.d*3.2;if(s<this.v.d*.12)return;const k=Math.min(1,m/s);this.vel=[x*k,y*k]}

  /* ---------- накази ---------- */
  near(k,px,py,rate){px??=this.cw/2;py??=this.ch/2;let g=this.g;if(!g||Math.hypot(g.px-px,g.py-py)>3)g=this.g={ld:g?g.ld:Math.log(this.v.d),px,py,P:this.grab(px,py)};g.k=rate;g.ld=cl(g.ld+Math.log(k),Math.log(DMIN),Math.log(DMAX));if(this.calm){this.v.d=Math.exp(g.ld);this.settle(0);this.hold(g.P,px,py);this.g=null}this.begin();this.on.move?.(this.v)}
  zoom(k,px,py){this.halt();this.near(k,px,py,7.5);return Promise.resolve()}
  turn(deg){this.halt();this.ga=(this.ga??this.v.az)+deg;this.kr=6.5;if(this.calm){this.v.az=norm(this.ga);this.ga=null}this.begin();this.on.move?.(this.v);return Promise.resolve()}
  tilt(deg){this.halt();this.gt=cl(deg,0,tmax(this.v.d));this.kr=6.5;if(this.calm){this.v.tilt=this.gt;this.gt=null}this.begin();this.on.move?.(this.v);return Promise.resolve()}
  // переліт найкоротшою для ока дорогою (van Wijk, Nuij): далекий спершу піднімається, близький іде рівно. Проміс дає true, якщо долетіли, false, якщо перебили
  go(v,ms){this.halt();this.g=null;this.ga=this.gt=null;this.p=null;const a={...this.v},b={...a,...v};b.az=a.az+ang(b.az,a.az);
    const p2=1.7,D=Math.hypot(b.x-a.x,b.y-a.y),w0=Math.max(1,a.d),w1=Math.max(1,b.d);let S,f;
    if(D<w0*.015){S=Math.abs(Math.log(w1/w0))/1.3;f=e=>[e,w0*Math.pow(w1/w0,e)]}
    else{const r=(w,s)=>{const q=(w1*w1-w0*w0+s*p2*p2*D*D)/(2*w*p2*D);return Math.log(Math.sqrt(q*q+1)-q)},r0=r(w0,1),r1=r(w1,-1),q=Math.sqrt(p2);S=(r1-r0)/q;f=e=>{const s=e*S*q+r0;return[w0/(p2*D)*(Math.cosh(r0)*Math.tanh(s)-Math.sinh(r0)),Math.min(w0*Math.cosh(r0)/Math.cosh(s),Math.max(w0,w1,DMAX))]}}
    if(ms===undefined)ms=this.calm?0:cl(420+S*620,500,2300);
    if(!(ms>0)){Object.assign(this.v,b);this.v.az=norm(b.az);this.settle(0);this.on.move?.(this.v);return Promise.resolve(true)}
    return new Promise(done=>{this.fl={a,b,f,ms,t:0,done};this.begin();this.on.move?.(this.v)})}
  setHome(h){this.h={...h}}
  home(ms){return this.h?this.go(this.pose(this.h),ms):Promise.resolve(false)}
  // ракурс на фасад: пробуються різні боки й нахили, виграє той, де видно вікна квартири, стіну навколо й власний дах
  pose(h){const G=this.G,a=h.az*R,nx=Math.sin(a),ny=Math.cos(a),b=G&&(G.inside(h.x-nx*1.5,h.y-ny*1.5)||G.inside(h.x-nx*3,h.y-ny*3)),H=b?(b.H||b.h):Math.max(9,h.floor*3+2),bz=b?RL.base(b):RL.h(h.x,h.y),z=Math.min(H-1,(h.floor-1)*3+1.6);
    let cx=h.x,cy=h.y,sz=40;if(b){const mx=(b.bb[0]+b.bb[2])/2-h.x,my=(b.bb[1]+b.bb[3])/2-h.y,L=Math.hypot(mx,my)||1,k=Math.min(L,14)/L;cx+=mx*k;cy+=my*k;sz=Math.min(78,Math.hypot(b.bb[2]-b.bb[0],b.bb[3]-b.bb[1]))}
    const ar=this.cw/this.ch,Db=cl(Math.max(H*1.7,sz*1.25,52)/(2*this.tn*.62*Math.min(1,ar*.78)),115,430),pt=[[0,0,z,3],[-5,0,z,1],[5,0,z,1],[0,0,Math.max(1.6,z*.45),1],[-9,0,Math.max(1.6,z*.6),.6],[9,0,Math.max(1.6,z*.6),.6],[0,-4,H+.6,.8]].map(q=>[h.x+nx*(.7+q[1])+ny*q[0],h.y+ny*(.7+q[1])-nx*q[0],q[2],q[3]]);let best=null;
    for(const o of[30,-30,16,-16,44,-44,0,56,-56,66,-66])for(const t of[62,55,68,47,38,28]){const v=norm(h.az+180+o),A=v*R,s=Math.sin(t*R),c=Math.cos(t*R),d=Db+H*.45/c,X=cx+Math.sin(A)*H*.45*s/c,Y=cy+Math.cos(A)*H*.45*s/c,px=X-Math.sin(A)*d*s,py=Y-Math.cos(A)*d*s,pz=d*c+RL.h(X,Y);let vis=0;
      if(G){if(this.top(px,py)>pz-8)continue;for(const q of pt)if(!blocked(G,px,py,pz,q[0],q[1],q[2]+bz,q[2]>H?b:null))vis+=q[3]}else vis=8;
      const sc=vis-Math.abs(Math.abs(o)-30)/42-Math.abs(t-61)/22+(o>0?.05:0);if(!best||sc>best.sc)best={sc,x:X,y:Y,d,az:v,tilt:t}}
    const{x,y,d,az,tilt}=best||{x:h.x,y:h.y,d:220,az:norm(h.az+205),tilt:50};return{x,y,d:cl(d,DMIN,DMAX),az,tilt}}
  // pad — пікселі, зайняті картками сторінки: [згори, справа, знизу, зліва]. Усі точки в кадрі з полями; маршрут краще видно трохи згори, тому крутий нахил зменшується
  fit(L,ms){if(!L||!L.length)return Promise.resolve(false);const v=this.v,a=v.az*R,sa=Math.sin(a),ca=Math.cos(a),P=L.map(p=>[p[0]*ca-p[1]*sa,p[0]*sa+p[1]*ca]),ar=this.cw/this.ch,tn=this.tn,[pt,pr,pb,pl]=this.pad,ox=(pl-pr)/this.cw,oy=(pb-pt)/this.ch-.05,px=Math.min(.6,(pl+pr)/this.cw+.18),py=Math.min(.6,(pt+pb)/this.ch+.18);let best;
    for(const t of[Math.min(v.tilt,52),44,32,18,0]){const s=Math.sin(t*R),c=Math.cos(t*R);let r=0,f=0,d=300;for(const p of P){r+=p[0]/P.length;f+=p[1]/P.length}
      const see=()=>{let x0=9,x1=-9,y0=9,y1=-9;for(const p of P){const u=p[0]-r,w=p[1]-f,k=1/(Math.max(d*.1,d+w*s)*tn);x0=Math.min(x0,u*k/ar);x1=Math.max(x1,u*k/ar);y0=Math.min(y0,w*c*k);y1=Math.max(y1,w*c*k)}return[x0,x1,y0,y1]};
      for(let i=0;i<40;i++){const[x0,x1,y0,y1]=see(),mx=(x0+x1)/2-ox,my=(y0+y1)/2-oy;r+=mx*d*tn*ar*.8;f+=my*d*tn/Math.max(.3,c)*.6;const q=Math.max((x1-x0)/2/(.94-px),(y1-y0)/2/(.86-py));d=cl(d*Math.pow(q||.01,.6),130,4000)}
      best={x:r*ca+f*sa,y:f*ca-r*sa,d:Math.min(d,DMAX),tilt:t};if(d<=DMAX)break}
    return this.go(best,ms)}

  /* ---------- карта ---------- */
  mapView(hpx){const G=this.G,{x,y,d,az}=this.v,m=2*d*this.tn/(hpx||this.ch),[lat,lng]=G.ll(x,y),C=G.C||E*Math.cos(lat*R);return{lat,lng,zoom:Math.log2(C/(512*m)),bearing:ang(az,0)}}
  fromMap(v,hpx){const G=this.G,[x,y]=G.xy(v.lat,v.lng),C=G.C||E*Math.cos(v.lat*R),m=C/(512*2**v.zoom);this.halt();this.drop();Object.assign(this.v,{x,y,d:m*(hpx||this.ch)/2/this.tn,az:norm(v.bearing||0),tilt:0});this.te=0;this.apply()}

  /* ---------- кадр ---------- */
  top(x,y){if(this.w.top)return this.w.top(x,y)||0;const b=this.G?.inside?.(x,y);return b?top_(b):RL.h(x,y)}
  // чи вільно камері при нахилі t. Навколо кожного будинку уявний намет: над дахом +6 м, далі від стіни нижче з ухилом 1:2. Тому камера починає підніматись заздалегідь, а не стрибає перед стіною
  clear(t){const{x,y,d,az}=this.v,a=az*R,s=d*Math.sin(t*R),z=d*Math.cos(t*R)+this.z0,G=this.G;if(z-this.z0<2.6)return false;if(!G?.grid)return true;const X=x-Math.sin(a)*s+(this.vx||0),Y=y-Math.cos(a)*s+(this.vy||0);if(RL.on&&z<RL.h(X,Y)+9)return false;const q=(tall(G)+6-z)/2+3;if(q<=0)return true;
    for(let i=Math.floor((X-q)/50);i<=Math.floor((X+q)/50);i++)for(let j=Math.floor((Y-q)/50);j<=Math.floor((Y+q)/50);j++)for(const b of G.grid.get(i+','+j)||[]){const r=(top_(b)+6-z)/2+3;if(r<=0||X<b.bb[0]-r||X>b.bb[2]+r||Y<b.bb[1]-r||Y>b.bb[3]+r)continue;if(wall(b.r[0],X,Y)<r)return false}
    return true}
  settle(dt){this.z0=RL.h(this.v.x,this.v.y);                            // справжній нахил: просимий, але над дахами
    const u=Math.min(this.v.tilt,tmax(this.v.d));let t=u;if(t>4&&!this.clear(t)){let a=t;while(a>0&&!this.clear(a))a-=3;let b=Math.min(t,a+3);a=Math.max(0,a);for(let i=0;i<6;i++){const m=(a+b)/2;this.clear(m)?a=m:b=m}t=a}
    if(t<u-.01)this.held=true;if(!dt||!this.held){this.te=t;this.tv=0;if(!dt)this.held=t<u-.01}                 // перешкод нема: нахил іде за рукою без відставання
    else{                                                                 // перешкода: пружина без коливань, угору швидко, назад повільно
      const e0=this.te-t,w=e0>0?13:this.gt!==null?13:5,q=Math.exp(-w*dt),k=(this.tv||0)+w*e0,e=(e0+k*dt)*q;this.tv=((this.tv||0)-w*k*dt)*q;this.te=cl(t+e,0,TMAX);if(t>=u-.01&&Math.abs(e)<.03&&Math.abs(this.tv)<.5){this.te=t;this.tv=0;this.held=false}}
    const a=this.v.az*R,{x,y,d}=this.v;for(let i=0;i<50;i++){const s=d*Math.sin(this.te*R),h=this.top(x-Math.sin(a)*s,y-Math.cos(a)*s);if(!h||d*Math.cos(this.te*R)+this.z0>h+1.2||this.te<=0)break;this.te=Math.max(0,this.te-1)}}
  update(dt){dt=Math.min(.05,Math.max(.001,dt||.016));const v=this.v,x0=v.x,y0=v.y;let hold=null;
    if(this.fl){const f=this.fl;f.t+=dt*1000;const k=Math.min(1,f.t/f.ms),e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2,[u,d]=f.f(e);v.x=f.a.x+(f.b.x-f.a.x)*u;v.y=f.a.y+(f.b.y-f.a.y)*u;v.d=d;v.az=norm(f.a.az+(f.b.az-f.a.az)*e);v.tilt=f.a.tilt+(f.b.tilt-f.a.tilt)*e;if(k>=1){Object.assign(v,f.b);v.az=norm(f.b.az);this.fl=null;f.done(true)}}
    else{
      const c=this.tc,p=this.p;
      if(c?.go){if(c.n==1)hold=[c.P,...c.L[0]];else if(c.til){const m=c.L.reduce((s,q,i)=>s+q[1]-c.l0[i][1],0)/c.L.length;v.tilt=soft(c.tilt-m*.32,0,tmax(v.d),4)}
        else{const[a,b]=c.L,mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2,D=Math.hypot(b[0]-a[0],b[1]-a[1])||1,q=ang(Math.atan2(b[1]-a[1],b[0]-a[0])/R,c.A);if(!c.rot&&Math.abs(q)*R*D/2>16&&Math.abs(q)>7)c.rot=Math.sign(q)*Math.abs(q);v.d=Math.exp(soft(Math.log(c.d*c.D/D),Math.log(DMIN),Math.log(DMAX),.12));if(c.rot)v.az=norm(c.az-(q-c.rot));hold=[c.P,mx,my]}}
      else if(p?.go&&!p.rot)hold=[p.P,p.x,p.y];
      else if(this.g){const g=this.g,l=Math.log(v.d),e=g.ld-l;if(Math.abs(e)<.0006){v.d=Math.exp(g.ld);hold=[g.P,g.px,g.py];this.g=null}else{v.d=Math.exp(l+e*ex(g.k,dt));hold=[g.P,g.px,g.py]}}
      else if(v.d<DMIN||v.d>DMAX){if(this.live){const m=v.d<DMIN?DMIN:DMAX,e=Math.log(m/v.d);v.d=Math.abs(e)<.001?m:v.d*Math.exp(e*ex(9,dt))}}
      if(this.ga!==null){const e=this.ga-v.az;let q=e;if(Math.abs(q)>360)q=ang(this.ga,v.az);if(Math.abs(q)<.03&&!p?.go){v.az=norm(this.ga);this.ga=null}else{const n=v.az+q*ex(this.kr,dt),m=norm(n);this.ga+=m-n;v.az=m}}
      if(this.gt!==null){const e=this.gt-v.tilt;if(Math.abs(e)<.02&&!p?.go){v.tilt=this.gt;this.gt=null}else v.tilt+=e*ex(this.kr,dt)}
      const K=this.keys;if(K.size){const h=k=>K.has(k)?1:0,r=h('ArrowRight')-h('ArrowLeft'),f=h('ArrowUp')-h('ArrowDown'),z=h('Minus')+h('NumpadSubtract')-h('Equal')-h('NumpadAdd'),q=h('KeyE')-h('KeyQ');
        if(this.sh){v.az=norm(v.az+r*80*dt);v.tilt=cl(v.tilt+f*48*dt,0,tmax(v.d))}else if(r||f){const a=v.az*R,s=v.d*.95/Math.hypot(r,f),k=ex(9,dt);this.vel[0]+=((r*Math.cos(a)+f*Math.sin(a))*s-this.vel[0])*k;this.vel[1]+=((f*Math.cos(a)-r*Math.sin(a))*s-this.vel[1])*k}
        if(q)v.az=norm(v.az+q*80*dt);if(z)v.d=cl(v.d*Math.exp(z*1.5*dt),DMIN,DMAX)}
      if(!hold&&(this.vel[0]||this.vel[1])){v.x+=this.vel[0]*dt;v.y+=this.vel[1]*dt;if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].some(k=>K.has(k))||this.sh){const k=Math.exp(-dt*(this.calm?40:4.3));this.vel[0]*=k;this.vel[1]*=k;if(Math.hypot(...this.vel)<v.d*.006)this.vel=[0,0]}}}
    this.settle(dt);if(hold){this.hold(...hold);const H=this.hist,n=performance.now();H.push([v.x,v.y,n]);while(H.length>2&&n-H[0][2]>90)H.shift()}
    {const k=ex(14,dt);this.vx=(this.vx||0)+(cl((v.x-x0)/dt*.17,-16,16)-(this.vx||0))*k;this.vy=(this.vy||0)+(cl((v.y-y0)/dt*.17,-16,16)-(this.vy||0))*k}
    const w=this.was,ch=w.x!=v.x||w.y!=v.y||w.d!=v.d||w.az!=v.az||w.te!=this.te||w.z!=this.z0||w.f!=this.w.orb?.fov;
    if(ch){this.apply();this.on.move?.(v)}else if(this.live&&!this.moving){this.live=false;this.on.end?.()}
    return ch||this.moving}
  apply(){const o=this.w.orb,{x,y,d,az}=this.v,a=az*R,t=this.te*R,s=Math.sin(t),c=Math.cos(t),fx=Math.sin(a),fz=-Math.cos(a),[X,U,F]=this.ax;
    X.set(Math.cos(a),0,Math.sin(a));U.set(fx*c,s,fz*c);F.set(-fx*s,c,-fz*s);o.up.set(0,1,0);o.quaternion.setFromRotationMatrix(this.q.makeBasis(X,U,F));o.position.set(x-fx*s*d,c*d+this.z0,-y-fz*s*d);
    const n=cl(Math.min(d,c*d*2.2)*.02,.6,12),f=(RL.on?15000:6000)+d;if(Math.abs(o.near-n)>n*.04||Math.abs(o.far-f)>60){o.near=n;o.far=f;o.updateProjectionMatrix()}o.updateMatrixWorld(true);
    Object.assign(this.was,{x,y,d,az,te:this.te,z:this.z0,f:o.fov});this.w.focus?.(x,y,d)}
}
