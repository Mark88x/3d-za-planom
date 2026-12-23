// Місце: одне вікно з трьома виглядами (3D, карта, з вікна), адреса, поверх і бік будинку, «Поруч» із шляхами вулицями, картки будинків, вулиць і закладів.
// Тут лише зв'язок між модулями: дані (geo, route, poi), карта (map), 3D (world, cam, labels). Малювання 3D лишається за app.js.
import {Geo} from './geo.js';
import {Walk} from './route.js';
import {CAT,places,around,aroundSoon} from './poi.js';
import {TYPES,MINE} from './types.js';
import {Cam} from './cam.js';
import {Labels} from './labels.js';
import {PlaceMap} from './map.js';
import {S,X,$,A,R,esc,norm,cl,ang,calm,small,poke,txt,phone,go,dist,adr,ic,ICO} from './state.js';
import {side} from './sun.js';
import {north,bar} from '../brand/brand.js';

export let cam=null,lab=null,map=null,walk=null,near=[],all=[];
let W=null,Q=null,job=0,last=null,tw=null,NN=null;
export const xy=()=>X.G?X.G.xy(S.lat,S.lng):[0,0];
const fls=b=>b.fl||Math.max(1,Math.round(b.h/3)),top=()=>S.b?fls(S.b):30,mid=b=>[(b.bb[0]+b.bb[2])/2,(b.bb[1]+b.bb[3])/2],up1=t=>t[0].toUpperCase()+t.slice(1);
const what=b=>up1((TYPES[b.t]||TYPES.other).one),plur=(n,a,b,c)=>n+' '+(n%10==1&&n%100!=11?a:n%10>1&&n%10<5&&(n%100<12||n%100>14)?b:c);

/* ---------- квартира на фасаді ---------- */
function rays(){const G=X.G;if(!G||!G.B.length)return;const[x,y]=xy(),z=(S.floor-1)*3+1.5,a=S.az*R;X.hz=[-1.7,2.2].map(o=>G.horizon(x+Math.sin(a)*.4+Math.cos(a)*o,y+Math.cos(a)*.4-Math.sin(a)*o,z));X.opp=1e9;for(let d=-20;d<=20;d++)X.opp=Math.min(X.opp,X.hz[0].D[(Math.round(S.az)+d+720)%360])}
export function seatNow(){const[x,y]=xy();W?.place(x,y,S.az,S.floor);const h={x,y,az:S.az,floor:S.floor};cam?.setHome(h);lab?.set({home:h});map?.home({lat:S.lat,lng:S.lng,az:S.az,b:S.b,floor:S.floor})}
export function settle(){rays();seatNow();X.settle();glinks()}
const seat=(f,anim)=>{const[la,lo]=X.G.ll(f.x,f.y);S.lat=la;S.lng=lo;if(anim&&!calm)tw={a:S.az,d:ang(f.az,S.az),t:0};else{S.az=f.az;tw=null;settle();nearby()}};
export function tween(dt){if(!tw)return false;tw.t=Math.min(1,tw.t+dt/.6);S.az=norm(tw.a+tw.d*(1-Math.pow(1-tw.t,3)));S.turn=1;if(tw.t>=1){tw=null;S.turn=0;settle();nearby()}return true}
const sides=()=>{const L=[];if(X.G&&S.b)for(const f of X.G.facades(S.b).sort((a,b)=>b.L-a.L))if(!L.some(q=>Math.abs(ang(q.az,f.az))<25))L.push(f);return L.sort((a,b)=>a.az-b.az)};
export function attach(){const L=sides();if(!L.length)return settle();const d=f=>Math.abs(ang(f.az,S.az));S.moved=1;seat(L.reduce((a,b)=>d(b)<d(a)?b:a),true)}
export function flip(){const L=sides();if(!L.length)return;let k=0;L.forEach((f,i)=>{if(Math.abs(ang(f.az,S.az))<Math.abs(ang(L[k].az,S.az)))k=i});S.moved=1;seat(L[(k+1)%L.length],true)}
function floors(){txt($('fl'),S.floor);txt($('flh'),S.b?`із ${Math.max(top(),S.floor)}`:'')}
async function address(){const b=S.b,G=X.G,e=$('adr');if(!b||!G){txt(e,'');return}const a=adr(G.addr(b)||'');txt(e,a||'Будинок без адреси на карті');stamp(a);const w=adr(await G.where(b)||'');if(S.b!=b||X.G!=G)return;if(w){txt(e,w);b.ad??=w}stamp(w||a,b.ct)}
const stamp=(a,c)=>{if(!a&&!c)return;txt($('mis'),[c,a].filter(Boolean).join(', '))};
export function lift(d){S.floor=S.want=cl(S.floor+d,1,40);S.moved=1;if(S.b&&S.floor>top()){S.b.H=S.floor*3+1;W&&W.own(S.b)}floors();settle()}

/* ---------- нове місце ---------- */
export async function put(lat,lng,free=false){
  S.lat=lat;S.lng=lng;const id=++job;let G=X.G;
  const land=async(re,early)=>{const[x,y]=G.xy(lat,lng);let f=null;if(free&&S.shared){const b=G.snap(x,y,30);f=b&&{...b,x,y,az:S.az}}f??=G.snap(x,y,160)||G.snap(x,y,700);
    if(!f&&!early&&last){const p=last;last=null;say('Тут немає будинків. Натисніть ближче до забудови.');S.want=p.floor;return put(p.lat,p.lng)}
    const was=S.b;if(f){[S.lat,S.lng]=G.ll(f.x,f.y);S.az=f.az;S.b=f.b;const t=top();S.floor=S.shared&&free?S.want:Math.min(S.want,Math.max(t,f.b.H?Math.round((f.b.H-1)/3):0));if(S.floor>t)f.b.H=S.floor*3+1}else S.b=null;
    if(re&&W){await W.ready;if(id!=job)return;W.setGeo(G);X.built=true}if(W&&(re||was!=S.b))W.own(S.b);if(f)last={lat:S.lat,lng:S.lng,floor:S.floor};floors();settle();address();if(re)lab?.set({G});if(cam&&(re||free))cam.home(0);else cam?.home(calm?0:1100);if(re)map?.geo(G,all);poke(3);nearby()};
  if(G){const[x,y]=xy(),d=Math.hypot(x,y);if(d<6000){say('');if(d>700&&await G.more(x,y)){if(id!=job)return;grew()}if(id!=job)return;return land(false)}}
  G=X.G=new Geo(lat,lng);S.b=null;S.sel=null;X.hz=[null,null];X.built=false;walk=null;near=[];all=[];list();X.settle();let early=false;
  await G.load(()=>{if(id!=job||X.G!=G)return;if(G.mid&&!early){early=true;G.classify();if(G.B.length>40)land(true,true)}});if(id!=job||X.G!=G)return;
  if(!G.B.length&&G.fail){fail();return}G.classify();if(X.built)grew();await land(!X.built)}
function fail(){$('nr').innerHTML='<li class="wait">Карта не завантажилась. Перевірте інтернет і <button type="button" class="again">спробуйте ще раз</button>.</li>'}
function grew(){W?.grew();if(walk)walk.grow();all=places(X.G);lab?.set({G:X.G,places:all});map?.geo(X.G,all)}
// камера або карта поїхали далі від дому: довантажити плитки, але лише коли рух скінчився
let asked=[0,0],asking=false;
async function further(x,y){const G=X.G;if(!G||asking||!X.built||Math.hypot(x-asked[0],y-asked[1])<450)return;asking=true;asked=[x,y];try{if(await G.more(x,y)&&X.G==G){G.classify();grew();poke(3)}}finally{asking=false}}

/* ---------- поруч ---------- */
let nj=0,op=-1,more=false;
export async function nearby(){const G=X.G;if(!G)return;const id=++nj,[x,y]=xy();try{const show=L=>{if(id!=nj||X.G!=G)return;near=L;op=-1;list();map?.near(near);lab?.set({G,walk,places:all,near});poke(3)};
    if(walk&&walk.G==G&&walk.g){walk.from(x,y,S.b);all=places(G);show(around(G,walk))}else{const w=walk=new Walk(G);await w.ready;if(id!=nj||X.G!=G)return;w.from(x,y,S.b);const L=await aroundSoon(G,w,show);all=places(G);show(L)}
    if(id==nj&&S.sel)pick(null)}catch(e){console.error(e)}}
const walkable=c=>c.list.filter(p=>p.min<=15).length-1,own_=(p,c)=>p.addr&&c.list.filter(q=>q.name==p.name).length>2?adr(p.addr):p.name;
const em=it=>`<em>${it.min} хв<i>${dist(it.m)}</i></em>`;
function list(){const e=$('nr');if(!near.length){e.innerHTML='<li class="wait">Рахую дороги навколо…</li>';return}const n=more?near.length:Math.min(7,near.length);
  e.innerHTML=near.slice(0,n).map((c,i)=>`<li class="${i==op?'op':''}"><button class="cr" data-c="${i}" aria-expanded="${i==op}">${ic(c.d)}<span><b>${esc(c.n)}</b><small>${esc(c.list[0].name)}${walkable(c)>0?`, ще ${walkable(c)} до 15 хв`:''}</small></span>${em(c.list[0])}</button>${i==op?`<ul class="cl">${c.list.slice(0,12).map((p,j)=>`<li><button data-p="${j}" class="${S.sel&&S.sel.id===p.id?'on':''}" title="${esc(p.addr||'')}"><b>${esc(own_(p,c))}</b>${em(p)}</button></li>`).join('')}</ul>`:''}</li>`).join('')+(n<near.length?`<li><button class="more" data-more="1">Показати ще ${near.length-n}</button></li>`:'')}
function listed(){const e=$('nr'),b=document.activeElement;const k=e.contains(b)?[b.dataset.c,b.dataset.p]:null;list();if(k){const q=k[1]!==undefined?e.querySelector(`.cl [data-p="${k[1]}"]`):e.querySelector(`[data-c="${k[0]}"]`);q?.focus({preventScroll:true})}}
// заклад із карти чи 3D може не бути у списку «Поруч»: тоді шлях рахується тут
const full=p=>{for(const c of near)for(const it of c.list)if(it==p||it.id===p.id)return it;const r=walk&&walk.g&&walk.to(p.x,p.y,p.b,p);return r?{id:p.id,cat:p.cat,name:p.name,rank:p.rank,x:p.x,y:p.y,b:p.b,s:p.s,m:Math.round(r.m),min:r.min,ok:r.ok,addr:p.b?X.G.addr(p.b):X.G.addr(p.x,p.y),path:()=>r.path}:p};
export function pick(p,from){const it=p&&full(p);S.sel=S.sel&&it&&S.sel.id===it.id&&from!='keep'?null:it||null;hide();const s=S.sel;if(s&&from!='list'){const i=near.findIndex(c=>c.list.some(q=>q.id===s.id));if(i>=0){op=i;if(i>6)more=true}}listed();const L=s?.path?.();W?.route(L||null);lab?.set({sel:s});map?.show(s);poke(3);if(!s)return;
  if(phone()&&from=='list')go($('stage'),'center');const c=CAT.find(c=>c.id==s.cat),rows=[];if(c&&!s.name.toLowerCase().includes(c.n.toLowerCase()))rows.push(['Що це',c.n]);if(s.addr)rows.push(['Адреса',adr(s.addr)]);if(s.m!==undefined)rows.push(['Пішки',`${s.min} хв, ${dist(s.m)}`]);
  const[a,b]=[`${S.lat.toFixed(6)},${S.lng.toFixed(6)}`,X.G.ll(s.x,s.y).map(v=>v.toFixed(6)).join(',')];
  card(esc(s.name),rows,`<a href="https://www.google.com/maps/dir/?api=1&origin=${a}&destination=${b}&travelmode=walking" target="_blank" rel="noopener">Дорога в Google Maps</a>`);
  if(S.mode=='win')view('map');else if(S.mode=='out'&&from!='3d'&&L){pad();cam.fit(L,calm?0:900)}}

/* ---------- картка у вікні ---------- */
let sb=null,st_=null;
function card(h,rows,acts){const e=$('bc');e.innerHTML=`<div class="hd2"><h3>${h}</h3><button class="x" aria-label="Закрити">${ICO.x}</button></div>${rows.length?`<dl>${rows.map(([a,b])=>`<div><dt>${a}</dt><dd>${esc(b).replace(/\d+[а-яіїєґ]*-[а-яіїєґ\d]+/gi,m=>`<span class="nw">${m}</span>`)}</dd></div>`).join('')}</dl>`:''}${acts?`<div class="act">${acts}</div>`:''}`;e.hidden=false}
function pad(){if(!cam)return;const e=$('bc'),w=$('stage').clientWidth;cam.pad=e.hidden||phone()?[64,64,40,24]:[64,72,40,Math.min(w*.42,e.offsetWidth+36)]}
export function hide(){$('bc').hidden=true;W?.select(null);map?.select?.(null);sb=st_=null}
function building(b){hide();sb=b;W?.select(b);map?.select?.(b);const G=X.G,own=b==S.b,[x,y]=mid(b),a=adr(b.ad||G.addr(b)||''),L=[...new Set(all.filter(p=>p.b==b).map(p=>p.name))],r=!own&&walk?.g?walk.to(x,y,b):null,n=own?Math.max(fls(b),S.floor):fls(b),rows=[];
  if(own||a)rows.push(['Що це',own?'ваш будинок':(TYPES[b.t]||TYPES.other).one]);if(b.k!='shed')rows.push(['Поверхів',String(n)]);if(r&&r.ok)rows.push(['Пішки від квартири',`${r.min} хв, ${dist(r.m)}`]);if(L.length)rows.push(['Усередині',L.slice(0,4).join(', ')+(L.length>4?` і ще ${L.length-4}`:'')]);
  card(esc(own&&!a?'Ваш будинок':a||what(b)),rows,own?`<button data-a="flip">Інший бік будинку</button>${S.mode=='win'?'':'<button data-a="win">Подивитись із вікна</button>'}`:'<button data-a="put">Поставити квартиру сюди</button>');poke(2);
  G.where(b).then(w=>{if(sb==b&&w&&adr(w)!=a){const t=$('bc').querySelector('h3');if(t){txt(t,adr(w));if(!a&&!own)building(b)}}}).catch(()=>{})}
function street(s){hide();st_=s;const L=near.flatMap(c=>c.list).filter(p=>(p.addr||'').startsWith(s.n+',')).slice(0,4);card(esc(adr(s.n)),L.map(p=>[esc(p.name),`${p.min} хв`]),'<button data-a="along">Подивитись уздовж</button>')}
function along(s){const l=s.l;let k=0,d=1e9;for(let i=1;i<l.length;i++){const m=Math.hypot((l[i][0]+l[i-1][0])/2-s.x,(l[i][1]+l[i-1][1])/2-s.y);if(m<d){d=m;k=i}}const a=Math.atan2(l[k][0]-l[k-1][0],l[k][1]-l[k-1][1])/R,v=cam.v.az,z=Math.abs(ang(a,v))<90?a:a+180;cam.go({x:s.x,y:s.y,d:150,az:norm(z),tilt:74},calm?0:1200)}
export function say(t){$('res').innerHTML=t?`<p>${esc(t)}</p>`:''}
export function hint(t,ms=1600){const e=$('hint');txt(e,t);e.classList.add('on');clearTimeout(hint.t);hint.t=setTimeout(()=>e.classList.remove('on'),ms)}
// підказка під курсором у 3D: та сама виноска, що й у кадрі кімнати
function tip(h,px,py){const t=$('tip');t.hidden=!h;if(!h)return;t.classList.toggle('l',px>$('stage').clientWidth-320);t.style.left=px+'px';t.style.top=Math.max(76,py)+'px';if(t._h!=h){t._h=h;t.innerHTML=`<span>${h}</span>`}}

/* ---------- один екран, три вигляди ---------- */
const till=(p,ms)=>Promise.race([p,new Promise(r=>setTimeout(r,ms+500))]);   // політ могла перебити інша дія
let vj=0;const H=()=>$('stage').clientHeight;
export async function view(m,quick){if(m==S.mode&&view.ok)return;const p=view.ok?S.mode:null,id=++vj;view.ok=true;S.mode=m;hide();tip();const st=$('stage');for(const[i,k]of[['vm','map'],['vo','out'],['vw','win']])$(i).setAttribute('aria-pressed',k==m);$('lgd').hidden=m!='map';
  const fly=!quick&&!calm&&p;X.save();X.look();poke(4);
  if(m=='map'){await openMap();if(id!=vj)return;if(p=='out'&&cam){if(fly)await till(cam.go({tilt:0,az:0},700),700);if(id!=vj)return;map.setView(cam.mapView(H()))}if(cam)cam.enabled=false;st.dataset.v='map';NN?.(map.view().bearing);if(S.sel)map.show(S.sel);return}
  if(!cam){st.dataset.v=m;return}$('v3').setAttribute('aria-label',m=='out'?'Район у 3D':'Вид із вікна');
  if(m=='out'){if(p=='map'&&map?.ready){cam.fromMap(map.view(),H());st.dataset.v='out';cam.enabled=true;await new Promise(r=>setTimeout(r,120));if(id!=vj)return;if(S.sel?.path){pad();cam.fit(S.sel.path(),calm?0:1000)}else cam.go({tilt:58,d:cl(cam.v.d,140,460)},calm?0:1100)}else{st.dataset.v='out';cam.enabled=true;if(p=='win'&&fly){const[x,y]=xy();cam.go({x,y,d:60,az:norm(S.az+180),tilt:74},0);cam.home(1200)}}}
  if(m=='win'){if(p=='out'&&fly){const[x,y]=xy();cam.enabled=false;await till(cam.go({x,y,d:46,az:norm(S.az+180),tilt:74},900),900);if(id!=vj)return}cam.enabled=false;st.dataset.v='win'}
  poke(4)}
let mp=null;const openMap=()=>mp??=(async()=>{map=new PlaceMap($('map'),{small,calm,cats:CAT});map.on.place=(la,lo)=>{if(!X.G)return;const b=X.G.inside(...X.G.xy(la,lo));if(b)building(b);else{S.moved=1;S.shared=0;put(la,lo)}};map.on.pick=p=>pick(p,'map');map.on.move=()=>{if(S.mode!='map'||!X.G)return;const v=map.view();NN?.(v.bearing);if(v.zoom>14.6)further(...X.G.xy(v.lat,v.lng))};
  await map.init({lat:S.lat,lng:S.lng,zoom:small?15.4:15.9,bearing:0});map.map?.on?.('rotate',()=>S.mode=='map'&&NN?.(map.view().bearing));if(X.G)map.geo(X.G,all);map.home({lat:S.lat,lng:S.lng,az:S.az,b:S.b,floor:S.floor});map.near(near);map.legend($('lgd'))})();
// що зараз видно насправді: під час перельоту S.mode уже новий, а на екрані ще старий вид, і камера має рухатись
export function frame(){const v=$('stage').dataset.v||S.mode;return v=='map'?null:v}
// місця, зайняті кнопками й карткою: підписи закладів туди не стають
let tk=[],tt=0;function taken(){const t=performance.now();if(t-tt<400)return tk;tt=t;const o=$('stage').getBoundingClientRect();return tk=A('.vs,.ctl,#bc,.mb',$('stage')).filter(e=>e.offsetWidth&&!e.hidden).map(e=>{const b=e.getBoundingClientRect();return[b.left-o.left-2,b.top-o.top-2,b.right-o.left+2,b.bottom-o.top+2]})}
let br=0;export function gauges(){if(!cam||S.mode!='out')return;NN?.(cam.v.az);const m=2*cam.v.d*cam.tn/Math.max(1,$('v3').clientHeight);if(Math.abs(m/br-1)>.02){br=m;bar($('bar'),m,small?100:140)}}

export function initPlace(o){W=o.W;Q=o.Q;const st=$('stage'),v3=$('v3');
  if(W){cam=new Cam(W,v3,{small,calm});lab=new Labels(W,cam,$('lab'),{small});cam.on.hint=t=>hint(t);cam.on.move=()=>poke(1);cam.on.start=()=>{tip();st.classList.add('mv')};cam.on.end=()=>{st.classList.remove('mv');further(cam.v.x,cam.v.y)};lab.blk=taken;lab.on.pick=p=>p&&pick(p,'3d');lab.on.home=()=>cam.home(calm?0:1000);
    cam.on.tap=(px,py)=>{const s=lab.street?.(px,py);if(s)return street(s);const h=W.pick(px/v3.clientWidth*2-1,1-py/v3.clientHeight*2);if(!h)return hide();if(h.stop){const p=all.find(p=>Math.hypot(p.x-h.stop.x,p.y-h.stop.y)<40&&/bus|tram|metro|rail/.test(p.cat))||h.stop;return pick(p,'3d')}if(h.home&&S.b)return building(S.b);h.b?building(h.b):hide()};
    let ht=0;v3.addEventListener('pointermove',e=>{if(e.pointerType=='touch'||e.buttons||e.timeStamp-ht<40)return;ht=e.timeStamp;const r=v3.getBoundingClientRect(),x=e.clientX-r.x,y=e.clientY-r.y,u=x/r.width,v=y/r.height;
      if(S.mode=='out'){if(cam.moving)return tip();const s=lab.hov?.(x,y),h=s?null:W.pick(u*2-1,1-v*2),b=h&&(h.b||h.home&&S.b)||null;W.hover(b);v3.style.cursor=s||b||h&&h.stop?'pointer':'grab';tip(s?`<b>${esc(adr(s.n))}</b>`:b?`<b>${esc(adr(b.ad||X.G.addr(b)||'')||what(b))}</b><em>${b==S.b?'ваш будинок':plur(fls(b),'поверх','поверхи','поверхів')}</em>`:h&&h.stop?`<b>${esc(h.stop.name||'Зупинка')}</b>`:'',x,y);poke(1)}else if(S.mode=='win')far(u,v,x,y)});
    v3.addEventListener('pointerleave',()=>{W.hover(null);lab.hov?.();tip();poke(1)});v3.addEventListener('click',e=>{if(S.mode!='win')return;const r=v3.getBoundingClientRect(),h=seen((e.clientX-r.x)/r.width,(e.clientY-r.y)/r.height);if(h)building(h.b);else hide()})}
  $('bc').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.classList.contains('x')){if(S.sel)pick(null);return hide()}const a=b.dataset.a;if(a=='flip'){hide();flip()}if(a=='win')view('win');if(a=='along'&&st_){const s=st_;hide();along(s)}if(a=='put'&&sb){const[la,lo]=X.G.ll(...mid(sb));S.moved=1;S.shared=0;hide();put(la,lo)}};
  $('nr').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.classList.contains('again'))return location.reload();if(b.dataset.more){more=true;return list()}if(b.dataset.c!==undefined){const i=+b.dataset.c,o=op==i;op=o?-1:i;if(o){if(S.sel&&near[i].list.includes(S.sel))pick(null);else listed();return}S.sel=null;return pick(near[i].list[0],'list')}pick(near[op].list[+b.dataset.p],'list')};
  $('vm').onclick=()=>view('map');$('vo').onclick=()=>view('out');$('vw').onclick=()=>view('win');
  const on=(i,f)=>{const e=$(i);if(e)e.onclick=f},zm=k=>S.mode=='map'?map&&map.setView({zoom:map.view().zoom+k},250):cam?.zoom(k>0?1/1.5:1.5),tn=d=>S.mode=='map'?map&&map.setView({bearing:map.view().bearing+d},300):cam?.turn(d);
  on('zi',()=>zm(.8));on('zo',()=>zm(-.8));on('rl',()=>tn(-45));on('rr',()=>tn(45));NN=north($('nn'),()=>S.mode=='map'?map?.setView({bearing:0},400):cam?.go({az:0},calm?0:600));NN(0);$('nn').title='Північ угору';
  on('hm',()=>{if(S.mode=='map')map?.setView({lat:S.lat,lng:S.lng,zoom:16.4,bearing:0},calm?0:600);else cam?.home(calm?0:900)});on('fs',()=>big());on('fm',()=>lift(-1));on('fp',()=>lift(1));on('tl2',flip);
  addEventListener('keydown',e=>{if(e.key!='Escape')return;if(st.classList.contains('full')&&!document.fullscreenElement)big(false);else if(S.sel)pick(null);else hide()});document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&st.classList.contains('full'))big(false)});
  new IntersectionObserver(([e])=>{if(!e.isIntersecting&&phone())hide()}).observe(st);
  search();glinks()}
const TM=document.querySelector('.tm2');   // повзунок часу їде за вікном на весь екран
export async function big(v){const st=$('stage'),on=v??!st.classList.contains('full');st.classList.toggle('full',on);document.documentElement.classList.toggle('nos',on);if(cam)cam.full=on;map?.free?.(on);on?st.append(TM):st.after(TM);try{if(on)await st.requestFullscreen?.();else if(document.fullscreenElement)await document.exitFullscreen()}catch(e){}$('fs').setAttribute('aria-pressed',on);setTimeout(()=>{map?.resize();poke(4)},60)}

/* ---------- що видно у вікні: промінь із квартири крізь точку кадру ---------- */
function seen(u,v){const d=Q?.ray?.('win',u,v,$('v3').clientWidth/$('v3').clientHeight),G=X.G;if(!d||!G)return null;const a=S.az*R,E=d[0]*Math.cos(a)+d[1]*Math.sin(a),N=-d[0]*Math.sin(a)+d[1]*Math.cos(a),[x,y]=xy(),z=(S.floor-1)*3+1.4;for(let t=6;t<1500;t+=t<300?1.5:4){const h=z+d[2]*t;if(h<0)return null;const b=G.inside(x+E*t,y+N*t);if(b&&b!=S.b&&h<b.h)return{b,m:t}}return null}
function far(u,v,px,py){const h=seen(u,v);$('v3').style.cursor=h?'pointer':'';if(!h)return tip();const p=all.find(p=>p.b==h.b&&/uni|school|market|mall|hosp|kinder/.test(p.cat));tip(`<b>${esc(p?p.name:adr(h.b.ad||X.G.addr(h.b)||'')||what(h.b))}</b><em>${dist(h.m)}</em>`,px,py)}

/* ---------- пошук адреси або закладу ---------- */
function search(){$('find').onsubmit=async e=>{e.preventDefault();const v=$('q').value.trim();if(!v)return;const w=v.toLowerCase().split(/[\s,.]+/).filter(Boolean),own=all.filter(p=>w.every(k=>p.name.toLowerCase().includes(k))).map(p=>full(p)).filter(p=>p.m).sort((a,b)=>a.m-b.m).slice(0,4);say('Шукаю…');let L=[];
  try{const j=await(await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(v)}&limit=15&lang=default&lat=${S.lat}&lon=${S.lng}&bbox=22.1,44.3,40.3,52.4`)).json();const num=w.find(t=>/^\d/.test(t)),tk=w.filter(t=>t.length>3&&!/^\d/.test(t)&&!/^(вулиця|просп|проспект|площа)/.test(t)),hit=t=>tk.some(k=>(t||'').toLowerCase().includes(k)),nm=f=>{const p=f.properties;return(p.street&&p.housenumber&&num?[p.city||p.county,adr(p.street)+', '+p.housenumber]:[p.city||p.county,adr(p.name||''),[p.street&&adr(p.street),p.housenumber].filter(Boolean).join(', ')]).filter(Boolean).filter((v,i,a)=>a.indexOf(v)==i).join(', ')},
    sc=f=>{const p=f.properties;return(num&&(p.housenumber||'').toLowerCase()==num?4:0)+(hit(p.street)||p.type=='street'&&hit(p.name)?3:0)+(hit(p.city)?1:0)},sn=new Set();L=j.features.filter(f=>f.properties.countrycode=='UA').map((f,i)=>[sc(f),-i,f]).sort((a,b)=>b[0]-a[0]||b[1]-a[1]).map(q=>q[2]).filter(f=>!sn.has(nm(f))&&sn.add(nm(f))).slice(0,own.length?3:5).map(f=>[nm(f),f.geometry.coordinates])}catch(x){if(!own.length)return say('Пошук не відповів. Натисніть будинок на карті.')}
  if(!L.length&&!own.length)return say('Не знайшлося. Спробуйте місто й вулицю або натисніть будинок на карті.');$('res').innerHTML=own.map((p,i)=>`<button type="button" data-p="${i}">${esc(p.name)}<small>${p.min} хв пішки${p.addr?', '+esc(adr(p.addr)):''}</small></button>`).join('')+L.map(([n,c])=>`<button type="button" data-c="${c}">${esc(n)}</button>`).join('');$('res').own=own};
  $('res').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.p){const p=$('res').own[+b.dataset.p];say('');return pick(p,'find')}const[lo,la]=b.dataset.c.split(',').map(Number);say('');S.moved=1;S.shared=0;put(la,lo)}}
function glinks(){if($('toadr'))$('toadr').href=`adresa.html#lat=${S.lat.toFixed(6)}&lng=${S.lng.toFixed(6)}&az=${Math.round(S.az)}&f=${S.floor}`;const c=`${S.lat.toFixed(6)},${S.lng.toFixed(6)}`;$('gm').href=`https://www.google.com/maps/@?api=1&map_action=map&center=${c}&zoom=18&basemap=satellite`;$('gs').href=`https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${c}&heading=${Math.round(S.az)}`}
