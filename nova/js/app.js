// Mark88x, сторінка «квартира за планом». Один годинник на все: час рухає сонце в кімнатах, у розрізі, у районі й на плані.
// Один WebGL-рендер на сторінку: кожна сцена малюється в ньому й копіюється у своє полотно, тож відеокарта тримає текстури один раз.
import * as T from 'three';
import {dayCurve,side,sideIn,hm,dur,toMs} from './sun.js';
import {World} from './world.js';
import {Room} from './room.js';
import {Doll} from './doll.js';
import {skyU,setSky,stripMat} from './sky.js';
import {S,X,$,A,R,calm,small,now,cl,ss,txt,go,ROOMS,rel,sunNow,vis,inWin,spans,sum,moonNow,lampAuto,goal,poke,link} from './state.js';
import {initDial,dial} from './dial.js';
import * as Fr from './frame.js';
import * as Pl from './place.js';
import * as De from './detali.js';
import {initMore} from './more.js';
import {logo} from '../brand/brand.js';

/* ---------- один рендер на всі сцени ---------- */
const BW=small?1100:1680,BH=small?1200:1050;let r3=null,W=null,Q=null,D=null,strip=null,q=small?.8:1;const sU=skyU(),sX={asp:{value:7},hz:{value:0},sp:{value:new T.Vector2(.5,.5)}};
try{r3=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});r3.setPixelRatio(1);r3.setSize(BW,BH,false);r3.toneMapping=T.AgXToneMapping;r3.shadowMap.enabled=true;r3.shadowMap.type=T.PCFSoftShadowMap;r3.shadowMap.autoUpdate=false;r3.setScissorTest(true);
  W=new World(r3,small);Q=new Room(r3,W,small);D=new Doll(r3,small);W.place(0,0,S.az,S.floor);W.season(S.D);strip=new T.Scene();const m=new T.Mesh(new T.PlaneGeometry(2,2),stripMat(sU,sX));m.frustumCulled=false;strip.add(m)}catch(e){console.error(e);r3=W=Q=D=null;$('stage').classList.add('bad')}
const seen=new Map(),io=new IntersectionObserver(L=>{for(const e of L)seen.set(e.target,e.isIntersecting);poke()},{rootMargin:'80px'});for(const e of['sky','cv','v3','yr','dl'])io.observe($(e));
function blit(cv,w,h,draw){r3.setRenderTarget(null);r3.setViewport(0,0,w,h);r3.setScissor(0,0,w,h);if(draw()===false)return false;if(cv.width!=w||cv.height!=h){cv.width=w;cv.height=h}const c=cv.getContext('2d',{alpha:false});c.drawImage(r3.domElement,0,BH-h,w,h,0,0,w,h);return c}
const px=(el,ar,max=BW,k=q)=>{const w=Math.min(Math.round(Math.max(el.clientWidth,el.clientHeight/ar)*Math.min(devicePixelRatio||1,1.6)*k),max,BW,Math.floor(BH/ar));return[w,Math.round(w*ar)]};
const pane=()=>ROOMS[S.room][10],state=(s,i,lamp)=>({rel:rel(s.az),alt:s.alt,hv:vis(i,s),col:S.col,lamp,moon:s.alt<-5?moonNow(i):null});
function paintRoom(s){const c=ROOMS[S.room],e=$('cv');if(!Q.ready(c[0]))return;const[w,h]=px(e,.7,1400);if(c[7]!==null)W.window(86,1.4);const g=blit(e,w,h,()=>Q.draw(c[0],state(s,c[7],S.rv[pane()]),w,h));if(!g)return;Fr.blend(e,g);e.classList.add('ok')}
function paintDetali(s,dt){if(!D?.ready)return;const e=$('dl'),[w,h]=px(e,e.clientHeight/e.clientWidth);if(blit(e,w,h,()=>D.draw({rel:rel(s.az),alt:s.alt,hv:[vis(0,s),vis(1,s)],lamp:S.lv,col:{}},w,h,e)))e.classList.add('ok');De.callouts(dt)}
let bn=0;function paintStage(s){const e=$('v3'),m=Pl.frame();if(!m)return;
  if(m=='out'){if(!X.built)return;const[w,h]=px(e,e.clientHeight/e.clientWidth);blit(e,w,h,()=>{r3.toneMappingExposure=W.exposure?W.exposure(s.alt):1.15+.35*(1-ss(8,38,s.alt))+.55*(1-ss(-9,1,s.alt));W.outside(w,h)});Pl.lab.draw(e.clientWidth,e.clientHeight);Pl.gauges();const bz=W.busy?1:0;bn=bz?bn+1:0;$('stage').classList.toggle('busy',bn>25)}
  else{const[w,h]=px(e,.7,1400);if(!Q.ready('win'))return;W.window(52,1.12);blit(e,w,h,()=>Q.draw('win',state(s,0,S.rv[0]),w,h))}e.classList.add('ok')}
function paintSky(){const e=$('sky'),[w,h]=px(e,e.clientHeight/e.clientWidth,1500,Math.max(q,.8));sX.asp.value=e.clientWidth/e.clientHeight;r3.toneMappingExposure=1;blit(e,w,h,()=>{r3.render(strip,Q.qc)})}

/* ---------- годинник ---------- */
let lt=0,ld=0,slow=0,tick=0,play=false;const stop=()=>{play=false;$('play').setAttribute('aria-pressed',false)};
const ease=(a,b,k)=>Math.abs(b-a)<.004||calm?b:a+(b-a)*k;
function loop(t){requestAnimationFrame(loop);const dt=Math.min(.1,(t-lt)/1000);lt=t;if(document.hidden)return;
  if(play){S.to+=dt*48;if(S.to>=1440){S.to-=1440;S.min-=1440}}
  let mv=false;const d=S.to-S.min;if(Math.abs(d)>.05){S.min+=calm?d:d*(1-Math.exp(-dt*(play?30:13)));mv=true}
  // лампи: клацнули — розгоряються за чверть секунди, а коли тягнуть сонце, йдуть за ним без запізнення
  const a=sunNow().alt,k=1-Math.exp(-dt*(mv?40:10)),lg=S.lamp=='on'?1:S.lamp=='off'?0:lampAuto(a);
  if(S.lv!=lg){S.lv=ease(S.lv,lg,k);mv=true}if(S.lw!=S.win){S.lw=ease(S.lw,S.win,k);mv=true}for(let p=0;p<4;p++){const g=goal(p,a);if(S.rv[p]!=g){S.rv[p]=ease(S.rv[p],g,k);mv=true}}
  if(Pl.tween(dt))mv=true;if(mv||S.turn){if(S.turn){Pl.seatNow();S.turn=0}look();poke(1)}
  if(!r3)return;const out=Pl.frame()=='out'&&seen.get($('v3')),cm=out&&Pl.cam?.update(dt),dl=seen.get($('dl')),dm=dl&&D.ready&&(D.moving||!De.settled());
  const h=Q.hv;if(h.to!==undefined&&h.v!=h.to){h.v=calm?h.to:h.to>h.v?Math.min(1,h.v+dt*8):Math.max(0,h.v-dt*6);poke(1)}
  const fd=Fr.fading(),busy=mv||fd||cm||dm,step=busy?0:calm?1e9:small?48:30;if(!X.force&&t-ld<step)return;const el=t-ld;ld=t;const f=X.force;if(f)X.force--;
  if(busy&&el<400){slow=slow*.9+(el>42?.1:0);if(slow>.6&&q>.5){q=Math.max(.5,q-.15);slow=0}}
  const de=Math.min(.1,el/1000);W.tick(t/1000,de);sU.T.value=t/1000;tick++;const all=mv||fd||f;
  if(seen.get($('sky'))&&(all||tick%2))paintSky();if(seen.get($('cv'))&&(all||ROOMS[S.room][7]!==null&&!(tick%2)))paintRoom(X.cur);if(seen.get($('v3')))paintStage(X.cur);if(dl&&(busy||f))paintDetali(X.cur,de);
  if(thumbs.length&&!busy&&seen.get($('yr'))&&Q.ready('living')&&X.built)thumb(thumbs.shift())}

/* ---------- напис-вимикач: чотири шибки «88» — чотири кімнати, вгорі ліворуч вітальня ---------- */
const LG=logo($('logo')),L2=logo($('logo2'),{on:i=>light(i,!(S.rv[i]>.5))});let gk='';
// перемикач показує стан саме цієї кімнати: якщо тут світло клацнули окремо, позначка йде за ним
function seg(){const o=S.rl[pane()],v=o===null?S.lamp:o?'on':'off';A('#lamp [data-l]').forEach(b=>{const p=String(b.dataset.l==v);if(b.getAttribute('aria-pressed')!=p)b.setAttribute('aria-pressed',p)})}
function glow(){seg();const L=S.rv.map(v=>v>.5),k=L.join();if(k==gk)return;gk=k;LG.lit(L);L2.lit(L);const n=['у вітальні','у холі','у спальні','у санвузлі'].filter((_,i)=>L[i]);txt($('lit'),n.length==4?'Світло всюди ввімкнене':n.length?'Світло ввімкнене '+n.join(', ').replace(/, ([^,]+)$/,' і $1'):'Світло всюди вимкнене')}
function light(p,on){S.rl[p]=on?1:0;look();poke();Fr.resize()}
export function lamp(v){S.lamp=v;S.rl=[null,null,null,null];look();poke();save();Fr.resize()}
$('lamp').addEventListener('click',e=>{const b=e.target.closest('[data-l]');if(b)lamp(b.dataset.l)});
// у вікні району: вдень кнопка веде у вечір, уночі гасить і засвічує вікна; у виді з вікна це лампа своєї кімнати
const LT=document.querySelector('.lampt');LT.onclick=()=>{const m=LT.dataset.m;if(m=='night'){stop();S.to=cl((X.dc.set??1140)+75,0,1439);S.win=1;save()}else if(m=='room')light(0,!(S.rv[0]>.5));else{S.win=S.win?0:1;look();poke()}};
function lampText(alt){const m=S.mode=='win'?'room':alt>-3?'night':'win',on=m=='room'?S.rv[0]>.5:S.win>.5;LT.dataset.m=m;LT.setAttribute('aria-pressed',m!='night'&&on);txt(LT,m=='night'?'Показати вночі':m=='room'?(on?'Вимкнути лампу':'Увімкнути лампу'):on?'Погасити вікна':'Засвітити вікна')}

/* ---------- усе, що залежить від години ---------- */
const Yv=a=>cl(a/66,-.3,1)*.86,knobs=A('.kn'),clocks=A('.clock'),ln=document.querySelector('.ln');
function look(){const s=X.cur=sunNow(),on=[inWin(0,s),inWin(1,s)],x=S.min/14.4,rm=ROOMS[S.room],i=rm[7],lv=S.rv[rm[10]];dial(s,on);glow();if(W){W.when?.(toMs(S.D,S.min),S.lat,S.lng);W.sun(s.az,s.alt);W.lights(S.lw)}Pl.map?.sun?.(s.az,s.alt);setSky(sU,s.alt);sX.sp.value.set(S.min/1440,Yv(s.alt));
  for(const k of knobs)k.style.left=x+'%';ln.style.left=x+'%';$('band').classList.toggle('rt',x>78);$('kv').classList.toggle('lit',on[0]||on[1]);$('misce').classList.toggle('lit',on[0]);const c=hm(S.min);for(const k of clocks)txt(k,c);lampText(s.alt);
  txt($('sunt'),s.alt>0?`Сонце на ${sideIn(s.az)}, ${Math.round(s.alt)}° над горизонтом`:s.alt>-6?'Сутінки':'Сонце за горизонтом');for(const e of[$('band'),$('slim')]){e.setAttribute('aria-valuenow',Math.round(S.min));e.setAttribute('aria-valuetext',c)}
  const mo=i!==null&&s.alt<-6&&lv<.5?moonNow(i):null;
  txt($('say'),i===null?(lv<.5?'Тут немає вікна, без лампи темно навіть удень.':'Тут немає вікна, світло завжди від ламп.'):s.alt<-2.5?(lv>.5?'За вікном темно, увімкнені лампи.':mo&&mo.hv*mo.ph>.3&&mo.alt>4?'Лампи вимкнені, у вікно світить місяць.':'Лампи вимкнені, світло лише з вулиці.'):on[i]?'Сонце світить прямо у вікно.':s.alt<1?'Сонце сходить або сідає, прямих променів немає.':Math.cos(rel(s.az)*R)>.06?'Сонце закрив будинок навпроти.':'Сонце з іншого боку будинку.')}
X.look=look;
function drag(el){let on=false,id;const at=e=>{const b=el.getBoundingClientRect();S.to=cl((e.clientX-b.x)/b.width*1440,0,1439)},used=()=>document.body.classList.add('used');
  el.addEventListener('pointerdown',e=>{if(e.button)return;stop();used();on=true;id=e.pointerId;try{el.setPointerCapture(id)}catch(x){}at(e)});el.addEventListener('pointermove',e=>{if(on&&e.pointerId==id)at(e)});for(const n of['pointerup','pointercancel'])el.addEventListener(n,()=>{if(on){on=false;save()}});
  el.addEventListener('keydown',e=>{const k={ArrowRight:10,ArrowUp:10,ArrowLeft:-10,ArrowDown:-10,PageUp:60,PageDown:-60}[e.key];if(k){e.preventDefault();stop();used();S.to=cl(S.to+k,0,1439);save()}else if(e.key=='Home'||e.key=='End'){e.preventDefault();S.to=e.key=='Home'?0:1439}})}
drag($('band'));drag($('slim'));$('play').onclick=()=>{if(play)return stop();play=true;$('play').setAttribute('aria-pressed',true)};
function curve(){const dc=X.dc=dayCurve(S.D,S.lat,S.lng);$('arc').firstElementChild.setAttribute('d','M'+dc.c.map((s,i)=>`${i*10} ${(100-Yv(s.alt)*100).toFixed(1)}`).join('L'));const L=spans(S.D,0),H=[];if(dc.rise!==null)H.push([dc.rise,'схід '+hm(dc.rise),''],[dc.set,'захід '+hm(dc.set),'']);for(const h of[0,6,12,18,24])if(H.every(q=>!q[2]&&Math.abs(q[0]-h*60)>120||q[2]))H.push([h*60,h+':00',h==24?'e o':'o']);
  $('hrs').innerHTML=H.sort((a,b)=>a[0]-b[0]).map(q=>`<span class="${q[2]}" style="left:${q[0]/14.4}%">${q[1]}</span>`).join('')+L.map(a=>`<i style="left:${a[0]/14.4}%;width:${(a[1]-a[0])/14.4}%"></i>`).join('');$('slim').querySelector('.tr').style.background=`linear-gradient(90deg,${['var(--l) 0',...L.flatMap(a=>[`var(--l) ${a[0]/14.4}%`,`var(--a) ${a[0]/14.4}%`,`var(--a) ${a[1]/14.4}%`,`var(--l) ${a[1]/14.4}%`]),'var(--l) 100%'].join()})`;
  A('[data-d]').forEach(b=>{const v=b.dataset.d,D=v=='now'?now:{m:+v.split('-')[0],d:+v.split('-')[1]};b.setAttribute('aria-pressed',D.m==S.D.m&&D.d==S.D.d)});$('dt').value=`${S.D.y}-${String(S.D.m).padStart(2,'0')}-${String(S.D.d).padStart(2,'0')}`}
function setDay(D){S.D=D;curve();facts();W?.season(D);look();poke();save()}
A('[data-d]').forEach(b=>b.onclick=()=>{const v=b.dataset.d.split('-');setDay(v[0]=='now'?{y:now.y,m:now.m,d:now.d}:{y:now.y,m:+v[0],d:+v[1]})});$('dt').onchange=e=>{const v=e.target.value.split('-').map(Number);if(v[0]>1950&&v[0]<2100)setDay({y:v[0],m:v[1],d:v[2]})};

/* ---------- підсумки словами ---------- */
function facts(){const t=`Вікна на ${side(S.az)}`;txt($('az'),t);txt($('az2'),t);const a=spans(S.D,0);txt($('hrsun'),sum(a)?`Сонце у вітальні ${a.map(q=>hm(q[0])+'–'+hm(q[1])).join(', ')}`:'Цього дня пряме сонце у вікна не потрапляє');txt($('opp'),!X.G||!X.G.B.length?'Будую будинки навколо…':X.opp<880?`${S.floor} поверх. Найближчий будинок навпроти за ${Math.round(X.opp)} м.`:`${S.floor} поверх. Навпроти вільно майже на кілометр.`)}
let thumbs=[],yt;const YR=[['Зима',12,21,'21 грудня'],['Весна й осінь',3,20,'20 березня'],['Літо',6,21,'21 червня']];
$('yr').innerHTML=YR.map((y,i)=>`<button data-i="${i}"><div class="th"><canvas></canvas></div><div class="bar"></div><div class="bh"><span></span><span></span></div><h3>${y[0]}</h3><p class="big"></p><p class="tx"></p></button>`).join('');
function year(){thumbs=[];A('#yr>button').forEach((b,i)=>{const y=YR[i],D={y:S.D.y,m:y[1],d:y[2]},c=dayCurve(D,S.lat,S.lng),a=spans(D,0),z=spans(D,1),t=sum(a),Xp=m=>((m-c.rise)/(c.set-c.rise)*100).toFixed(2);const lg=a.reduce((p,s)=>!p||s[1]-s[0]>p[1]-p[0]?s:p,null),m=lg?(lg[0]+lg[1])/2:c.noon;b.onclick=()=>{setDay(D);stop();S.to=m;go($('kv'))};
  const g=b.querySelector('.big');g.textContent=t?dur(t):'Без сонця';g.classList.toggle('no',!t);b.querySelector('.tx').textContent=(t?`у вітальні, ${a.map(s=>hm(s[0])+'–'+hm(s[1])).join(', ')}`:'у вітальні')+(sum(z)?`. У спальні ${dur(sum(z))}`:t?'. У спальні без сонця':'. У спальні теж без сонця');b.querySelector('.bar').innerHTML='<i class="d" style="left:0;right:0"></i>'+a.map(s=>`<i class="s" style="left:${Xp(s[0])}%;width:${Xp(s[1])-Xp(s[0])}%"></i>`).join('');const h=b.querySelectorAll('.bh span');h[0].textContent='схід '+hm(c.rise);h[1].textContent='захід '+hm(c.set);b.setAttribute('aria-label',`${y[0]}, ${y[3]}: показати в кімнаті`);thumbs.push({c:b.querySelector('canvas'),D,m})});
  const D={y:S.D.y,m:3,d:22},b=Math.max(sum(spans(D,0)),sum(spans(D,1)));$('norm').textContent=b>=150?`22 березня в квартирі ${dur(b)} прямого сонця, а за нормою треба 2\u00a0год 30\u00a0хв.`:`22 березня в квартирі ${b?'лише '+dur(b):'немає'} прямого сонця. За нормою треба 2\u00a0год 30\u00a0хв, цього замало.`}
function thumb(o){const s=sunNow(o.D,o.m);W.season(o.D);W.sun(s.az,s.alt);W.window(86,1.4);const w=small?480:620,h=Math.round(w*.7);if(blit(o.c,w,h,()=>Q.draw('living',state(s,0,0),w,h)))o.c.classList.add('ok');W.season(S.D);W.sun(X.cur.az,X.cur.alt);poke()}

/* ---------- місце змінилось ---------- */
X.settle=()=>{curve();facts();look();poke();clearTimeout(yt);yt=setTimeout(year,250);save()};
let sv;function save(){clearTimeout(sv);sv=setTimeout(()=>{if(S.moved)history.replaceState(null,'','#'+link())},400)}X.save=save;
$('share').onclick=async()=>{const u=location.href.split('#')[0]+'#'+link(),b=$('share');try{await navigator.clipboard.writeText(u);b.textContent='Посилання скопійовано'}catch(e){prompt('Скопіюйте посилання',u)}setTimeout(()=>b.textContent='Скопіювати посилання на це місце',2500)};

Fr.initFrame({Q,K:De.kosht,light,window:()=>{Pl.view('win');go($('stage'),'center')},explode:o=>De.show(o)});
initDial({room:Fr.room,hall:()=>{go($('detali'));De.pickRoom('hall')},attach:Pl.attach,stop,save});$('tl').onclick=Pl.flip;Pl.initPlace({W,Q});De.initDetali({D,objs:Q?Q.objs:fetch('i/objects.json').then(r=>r.json())});initMore();
lamp(S.lamp);curve();Fr.room(0);facts();look();year();requestAnimationFrame(loop);Pl.put(S.lat,S.lng,true);
new IntersectionObserver(([e],o)=>{if(e.isIntersecting){o.disconnect();Pl.view(W?S.mode:'map',true);if(Q)Q.load('win').then(()=>poke())}},{rootMargin:'900px'}).observe($('stage'));
addEventListener('resize',()=>{poke(4);Fr.resize();Pl.map?.resize()});document.addEventListener('visibilitychange',()=>poke());
setTimeout(()=>Q&&ROOMS.reduce((p,c)=>p.then(()=>Q.load(c[0]).catch(()=>{})),Promise.resolve()).catch(()=>{}),4500);
window.__app={S,X,W,Q,D,De,get cam(){return Pl.cam},get lab(){return Pl.lab},get map(){return Pl.map},get near(){return Pl.near},get walk(){return Pl.walk},get q(){return q},put:Pl.put,pick:Pl.pick,view:Pl.view,room:Fr.room,lamp,light,look:()=>{look();poke()}};
