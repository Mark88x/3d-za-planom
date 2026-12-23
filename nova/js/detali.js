// «Квартира на деталі»: повзунок розкладає розріз, виноски з номерами ведуть до деталей, відомість поруч рахує кошторис.
// Розріз (doll.js) знає форму, кошторис (kosht.js) знає гроші, тут лише зв'язок між ними й шар виносок над полотном.
import {$,A,cl,calm,small,poke,esc,S,go} from './state.js';
import {Kosht,grn} from './kosht.js';
import {Konst} from './konst.js';
let D,K=null,cv,box,to=0,room=null,started=false,mine=false,sel=null,auto=null,near=false,svg=null;const tags=new Map();
export const kosht={color(c){K?.color(c)},async price(id){const k=await loadK();const d=k?.D?.i[id];return!d||d.no?null:grn(k.calc(id).sum)}};
export const visible=()=>near,doll=()=>D;
let kp=null;const loadK=()=>kp??=(async()=>{const O=await D_.objs;K=new Kosht($('ks'),{objects:O,on:{focus:(id,k)=>focus(id,k,'k'),hover:id=>{D?.glow?.(id);poke(4)},change(){D?.hide?.(K.ids.filter(i=>!K.isOn(i)&&K.D.items[i]&&!K.D.items[i].no));poke(8)}}});await K.load();K.room(room);return K})().catch(e=>{console.error(e);kp=null;return null});
/* конструктор: стає, коли готові й модель, і гроші; рядок #k=… відкриває чужий варіант */
let C=null;const K0=new URLSearchParams(location.hash.slice(1)).get('k');export const konst=()=>C;
async function loadC(){if(C||!D)return;const k=await loadK();if(!k)return;const c=new Konst(D,k,$('kn'),{objects:await D_.objs,on:{change(){poke(60)}}});try{await c.load();if(K0)await c.apply(K0);C=c;poke(60)}catch(e){console.error(e);$('kn').innerHTML='<p class="wait">Меблі для заміни не завантажились. Оновіть сторінку.</p>'}}
export function tab(p){for(const b of A('#pnt button'))b.setAttribute('aria-pressed',b.dataset.p==p);$('kn').hidden=p!='kn';$('ks').hidden=p!='ks'}
let D_={objs:Promise.resolve([])};const OB=new Map();

const set=n=>{to=cl(n,0,1);const e=$('ex');e.value=Math.round(to*1000)/10;e.setAttribute('aria-valuetext',to<.03?'зібрано':to>.97?'повністю розкладено':`розкладено на ${Math.round(to*100)} %`);D?.explode(to,room);if(to>.05&&was<=.05){C?.select(null);tab('ks')}else if(to<=.05&&was>.05)tab('kn');was=to;poke(4)};let was=0;
function glide(x){cancelAnimationFrame(auto);if(calm)return set(x);const a=to,t0=performance.now(),d=1400+1500*Math.abs(x-a);const f=()=>{const t=Math.min(1,(performance.now()-t0)/d),k=t<.5?2*t*t:1-(2-2*t)**2/2;set(a+(x-a)*k);if(t<1)auto=requestAnimationFrame(f)};auto=requestAnimationFrame(f)}
export function pickRoom(r,ms=900){room=r||null;A('#exr button').forEach(b=>b.setAttribute('aria-pressed',(b.dataset.r||null)==room));sel=null;D?.focus(null);D?.explode(to,room);D?.camera?.(room,calm?0:ms);K?.room(room);if(to<.05&&room)glide(1);poke(30)}
export function focus(id,k=null,from){if(id)tab('ks');sel=id??null;D?.focus(sel,k);if(sel&&from!='k')K?.pick(sel,k);if(sel&&to<.05&&from!='k')glide(.6);poke(20)}
const clear=()=>{if(sel===null)return;sel=null;D?.focus(null);K?.pick(null);poke(10)};
// з кадру кімнати: під'їхати сюди вже з розкладеним предметом
export function show(o){mine=true;start();go($('detali'));const f=()=>{if(!D?.ready)return setTimeout(f,150);const r=['living','kitchen','bed','bath','hall'].includes(o.room)?o.room:null;if(room!=r)pickRoom(r);glide(1);setTimeout(()=>focus(o.id),calm?0:900)};loadK();f()}

export function initDetali(o){D=o.D;D_=o;setTimeout(loadK,2600);Promise.resolve(o.objs).then(L=>{for(const q of Array.isArray(L)?L:Object.values(L||{}))OB.set(q.id,q)}).catch(()=>{});box=$('detali');cv=$('dl');if(!D){$('dw').parentElement.hidden=true;loadK();return}
  $('exr').onclick=e=>{const b=e.target.closest('button');if(b){mine=true;pickRoom(b.dataset.r)}};
  $('pnt').onclick=e=>{const b=e.target.closest('button');if(b){tab(b.dataset.p);if(b.dataset.p=='kn'&&to>.05)glide(0)}};
  $('ex').oninput=e=>{mine=true;cancelAnimationFrame(auto);set(e.target.value/100)};
  svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('aria-hidden','true');$('exl').append(svg);
  $('exl').onclick=e=>{const b=e.target.closest('button');if(b){const t=tags.get(b.dataset.t);t&&focus(t.id,t.k)}};
  $('exl').onpointerover=e=>{const b=e.target.closest('button'),t=b&&tags.get(b.dataset.t);for(const q of tags.values())q.l.classList.toggle('on',q==t);D.glow?.(t?t.id:null,t?t.k:null);poke(6)};$('exl').onpointerleave=()=>{for(const q of tags.values())q.l.classList.remove('on');D.glow?.(null);poke(6)};
  D.on.object=ob=>ob?focus(ob.id):clear();D.on.part=(ob,k)=>focus(ob.id,/^l\d/.test(k||'')?null:k);D.on.room=r=>pickRoom(r);D.on.hover=ob=>K?.mark?.(ob?ob.id:null);
  cv.addEventListener('pointerdown',()=>{mine=true;$('dw').classList.add('spun')});addEventListener('keydown',e=>{if(e.key=='Escape'&&near)clear()});
  cv.addEventListener('keydown',e=>{const t={ArrowLeft:[-15,0],ArrowRight:[15,0],ArrowUp:[0,8],ArrowDown:[0,-8]}[e.key];if(t){e.preventDefault();D.turn?.(...t);poke(20)}else if(e.key=='+'||e.key=='='||e.key=='-'){D.zoom?.(e.key=='-'?1.15:1/1.15);poke(20)}});
  new IntersectionObserver(([e])=>{near=e.isIntersecting;if(near){start();poke(4)}},{rootMargin:'600px'}).observe($('dw'));
  new IntersectionObserver(([e],ob)=>{if(!e.isIntersecting)return;ob.disconnect();},{threshold:.55}).observe($('dw'))}
$('ks').addEventListener('click',e=>{if(e.target.closest('[data-a=back]')){sel=null;D?.focus(null);poke(10)}});
function start(){if(started||!D)return;started=true;D.attach(cv);D.load().then(()=>{D.explode(to,room);D.camera?.(room,0);poke(10);return loadC()}).catch(e=>console.error(e));loadK()}

/* ---------- виноски: дві колонки обабіч, рядки стоять рівним кроком і плавно переїжджають, коли квартиру крутять ---------- */
const cross=(a,b,c,d)=>{const s=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);return s(a,b,c)*s(a,b,d)<0&&s(c,d,a)*s(c,d,b)<0};
const NS='http://www.w3.org/2000/svg';
function make(m,key,W){const b=document.createElement('button'),n=K?.pos?.(m.id),s=D.name?.(m.id,m.k)||'',w=m.k!=null&&OB.get(m.id)?.n||'',two=w&&w!=s;b.dataset.t=key;b.innerHTML=`<i class="no">${n??''}</i><span>${esc(s)}${two?`<small>${esc(w.toLowerCase())}</small>`:''}</span>`;b.setAttribute('aria-label',two?`${s}, ${w}`:s);b.style.opacity=0;const l=document.createElementNS(NS,'path'),c=document.createElementNS(NS,'circle');c.setAttribute('r',3);svg.append(l,c);$('exl').append(b);const t={id:m.id,k:m.k??null,b,l,c,r:m.x>W/2?1:0,y:null,o:0,n};t.w=b.offsetWidth;return t}
let moving=false;
export const settled=()=>!moving;
export function callouts(dt=.016){if(!D?.ready||!D.marks)return;const W=cv.clientWidth,H=$('dw').clientHeight,on=D.v>.35&&!sel,few=innerWidth<=1000,n=few?6:W>1000?8:6,M=on?D.marks(n+4).filter(m=>m.vis).slice(0,n):[],now=new Set();moving=false;
  for(const m of M){const key=m.id+'/'+(m.k??'');now.add(key);let t=tags.get(key);if(!t)tags.set(key,t=make(m,key,W));t.m=m;t.off=0;if(t.n===undefined&&K){t.n=K.pos(m.id);t.b.firstChild.textContent=t.n??''}}
  for(const[key,t]of tags)if(!now.has(key))t.off=1;
  // сторона міняється лише коли точка впевнено перейшла середину або колонка переповнена
  const L=[...tags.values()].filter(t=>!t.off);for(const t of L){if(t.r?t.m.x<W*.42:t.m.x>W*.58){t.r=1-t.r;t.y=null;t.o=0}}
  const half=Math.ceil(L.length/2);for(const r of[0,1]){const Z=L.filter(t=>t.r==r);if(Z.length>half+1){const t=Z.sort((a,b)=>r?a.m.x-b.m.x:b.m.x-a.m.x)[0];t.r=1-r;t.y=null;t.o=0}}
  const pad=W>900?28:14,step=46;
  if(!few)for(const r of[0,1]){const Z=L.filter(t=>t.r==r).sort((a,b)=>a.m.y-b.m.y),c=Z.length;if(!c)continue;const avg=Z.reduce((s,t)=>s+t.m.y,0)/c,y0=cl(avg-(c-1)*step/2-(r?0:20),30,Math.max(30,H-120-(c-1)*step)),lx=r?W-pad:pad,e=t=>lx+(r?-1:1)*(t.w+8);
    for(let q=0,f=1;f&&q<20;q++){f=0;for(let i=0;i<c-1;i++){const a=Z[i],b=Z[i+1];if(cross([e(a),y0+i*step],[a.m.x,a.m.y],[e(b),y0+(i+1)*step],[b.m.x,b.m.y])){Z[i]=b;Z[i+1]=a;f=1}}}
    Z.forEach((t,i)=>{t.ty=y0+i*step;t.lx=lx})}
  else{for(let q=0;q<30;q++)for(const a of L)for(const b of L)if(a!=b){a.px??=a.m.x;a.py??=a.m.y;b.px??=b.m.x;b.py??=b.m.y;const dx=b.px-a.px,dy=b.py-a.py,d=Math.hypot(dx,dy)||1;if(d<38){const s=(38-d)/2/d;a.px-=dx*s;b.px+=dx*s;a.py-=dy*s;b.py+=dy*s}}}
  const k=calm?1:1-Math.exp(-dt*9);
  for(const[key,t]of tags){const g=t.off?0:1;t.o+=(g-t.o)*(calm?1:1-Math.exp(-dt*(t.off?14:7)));if(Math.abs(g-t.o)>.01)moving=true;else t.o=g;if(t.off&&t.o<.02){t.b.remove();t.l.remove();t.c.remove();tags.delete(key);continue}
    const x=t.m.x,y=t.m.y;if(few){t.b.style.left=(t.px??x)+'px';t.b.style.top=(t.py??y)+'px';t.b.style.right='';t.px=t.py=undefined}
    else{t.y=t.y===null?t.ty:t.y+(t.ty-t.y)*k;if(Math.abs(t.ty-t.y)>.4)moving=true;const s=t.r?-1:1,e=t.lx+s*(t.w+4);t.b.classList.toggle('r',!!t.r);t.b.style[t.r?'right':'left']=pad+'px';t.b.style[t.r?'left':'right']='';t.b.style.top=t.y.toFixed(1)+'px';t.l.setAttribute('d',`M${e.toFixed(1)} ${t.y.toFixed(1)}h${s*16}L${x.toFixed(1)} ${y.toFixed(1)}`);t.c.setAttribute('cx',x.toFixed(1));t.c.setAttribute('cy',y.toFixed(1))}
    t.b.style.opacity=t.o.toFixed(2);t.l.style.opacity=(t.o*.75).toFixed(2);t.c.style.opacity=few?0:t.o.toFixed(2)}}
