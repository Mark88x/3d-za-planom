/* Екран «Квартира»: одна дія — натиснути річ, замінити, побачити суму. Полотно doll.js на весь екран, варіанти й гроші рахує konst.js + kosht.js,
   тут лише камера (кімната → річ → кімната) і одна нижня смуга, яка показує те, що потрібно саме зараз. */
import * as T from 'three';
import {Doll} from './doll.js';
import {Konst} from './konst.js';
import {Kosht,grn} from './kosht.js';
const $=i=>document.getElementById(i),E='\u00a0',R=Math.PI/180,h=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),cl=(x,a,b)=>Math.min(b,Math.max(a,x));
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,small=Math.min(innerWidth,innerHeight)<700||matchMedia('(pointer:coarse)').matches&&innerWidth<1000,phone=()=>innerWidth<=760,MS=calm?0:800;
const sg=v=>Math.round(v)?(v>0?'+':'−')+E+grn(Math.abs(v))+E+'грн':'ціна та сама',store=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch{return null}};
/* кімнати: з якого боку дивитись (азимут, нахил) на широкому й на вузькому екрані */
const ROOM={'':['Уся',-121,47,-121,54],living:['Вітальня',-158,38,-158,48],kitchen:['Кухня',-28,38,-28,46],bed:['Спальня',-160,42,-160,50],bath:['Санвузол',-112,44,-112,52],hall:['Хол',62,48,62,54]};
const LIGHT={rel:24,alt:26,hv:[1,1],lamp:0,col:{}};
const st=$('st'),bar=$('bar');let D,K,Q,W=0,H=0,room='',mode='rooms',cur=null,busy=0,need=1,last=0;   // cur: {s: набір конструктора} або {id: річ без варіантів}

/* ---------- завантаження з чесним поступом ---------- */
{const f0=window.fetch.bind(window),ALL=4.6e6;let got=0;const up=()=>{const b=$('ld')?.querySelector('b');if(b)b.style.width=cl(3+got/ALL*95,3,98)+'%'};window.fetch=async(u,o)=>{const r=await f0(u,o);if(!r.ok||!r.body||!/\/(d|i)\//.test(String(u.url||u)))return r;return new Response(r.body.pipeThrough(new TransformStream({transform(c,k){got+=c.length;up();k.enqueue(c)}})),{status:r.status,headers:r.headers})}}
async function boot(){
  const r=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance'});r.setPixelRatio(1);r.toneMapping=T.AgXToneMapping;r.setScissorTest(true);const cv=r.domElement;cv.tabIndex=0;cv.setAttribute('aria-label','Квартира в 3D. Стрілки крутять, плюс і мінус наближають');st.prepend(cv);
  const base=new URL('../',import.meta.url).href;D=new Doll(r,small,base+'d/');D.free=true;D.solo=true;D.auto=false;size();D.attach(cv);D.W=cv.clientWidth;D.H=cv.clientHeight;
  const O=fetch(base+'i/objects.json').then(q=>q.json());Q=new Kosht(null,{objects:await O});const lv=store('kv_lv');if(['0','1','2'].includes(lv))Q.lv=+lv;
  K=new Konst(D,Q,null,{objects:await O,on:{draw,tap,say}});D.on.hover=hover;let bw=0;D.post=U=>{bw+=((room=='bath'?1:0)-bw)*.06;U.gain.value*=1+.34*bw};   // санвузол без вікна: трохи більша витримка
  await K.load();const a=ang('');D.pad=pad();D.pd=[...D.pad];D.fly({room:null,az:a[0],el:a[1],z:zr(''),ms:0});bar.hidden=false;$('pr').hidden=false;ready=1;draw();D.pad=D.pd=pad();
  requestAnimationFrame(loop);setTimeout(()=>{cv.classList.add('on');$('po').classList.add('off');$('ld').classList.add('off');setTimeout(()=>{$('po').remove();$('ld').remove()},500);if(!store('kv_h'))$('hint').hidden=false},60);
  cv.addEventListener('keydown',e=>{const t={ArrowLeft:[-15,0],ArrowRight:[15,0],ArrowUp:[0,8],ArrowDown:[0,-8]}[e.key];if(t){e.preventDefault();D.turn(...t);need=1}else if('+=-'.includes(e.key)){D.zoom(e.key=='-'?1.15:1/1.15);need=1}});
  cv.addEventListener('pointerdown',()=>{$('tip').hidden=true});cv.addEventListener('pointerleave',()=>{$('tip').hidden=true});
  window.kv={D,K,Q,room:goRoom,pick,get s(){return{room,mode,cur:cur?.s?.id??cur?.id??null}}}}
let ready=0;
const zr=r=>innerWidth<innerHeight?1:r?.86:.93;   // на широкому екрані квартира може трохи заходити за поля
const ang=r=>{const a=ROOM[r]||ROOM[''],p=innerWidth<innerHeight;return[a[p?3:1]*R,a[p?4:2]*R]};
function size(){const w=st.clientWidth,q=st.clientHeight,k=Math.min(devicePixelRatio||1,Math.sqrt((small?1.25e6:2.3e6)/(w*q)),2);W=Math.round(w*k);H=Math.round(q*k);D.r.setSize(W,H,false);D.W=w;D.H=q;need=3}
/* яку частку полотна закривають верх, панель і смуга: квартира вписується в решту */
function pad(){const w=st.clientWidth,q=st.clientHeight,b=bar.hidden?0:st.getBoundingClientRect().bottom-bar.getBoundingClientRect().top,ks=!$('ks').hidden&&!phone()?440:0;return[(phone()?62:70)/q,ks/w,b/q,0]}
function loop(t){requestAnimationFrame(loop);if(document.hidden)return;const mv=D.moving||K.an.length||K.dg;if((D.go||D.tw||cur)&&!$('tip').hidden)$('tip').hidden=true;if(mv||need>0){need--;D.draw(LIGHT,W,H,D.el);marks()}else D.last=0}
addEventListener('resize',()=>{if(!D||!ready)return;size();D.pad=pad();if(D.sh)near(0);need=4});

/* ---------- камера: кімната ⇄ річ ---------- */
function goRoom(r,ms=MS){r=ROOM[r]?r:'';room=r;cur=null;mode='rooms';D.sl=null;D.focus(null);K.select(null);D.pad=pad();const a=ang(r);$('tip').hidden=true;D.fly({room:r||null,az:a[0],el:a[1],z:zr(r),ms})}
const back=()=>goRoom(room);
/* що саме показати: вузли речі й коробка навколо них */
function what(){if(cur.s){const s=cur.s;if(s.fin){let L=s.nodes;if(s.id=='dr')L=L.filter(q=>(q.id==73)==(room=='bed'));return{L,b:K.box(L)}}let L=s.act;if(!L?.length)L=D.nd.filter(q=>q.vr&&q.ks==s&&!q.rp);const F=s.id=='bed'?L.filter(q=>q.id<63||q.vr):s.id=='chest'?L:L;return{L,b:K.box(F,s.T)}}const L=D.nd.filter(q=>q.id==cur.id&&!q.pie&&!q.rp);return{L,b:K.box(L)}}
const FROM={kf:0,ku:0,ct:0,hd:0,dr:-90,ac:180,bw:-150};
function near(ms=MS){const{L,b}=what();if(!L.length)return;const az=D.go?D.go.a1:D.c.az,el=D.go?D.go.e1:D.c.el,p=[0,1,2].map(i=>(b[i]+b[i+3])/2);D.sl=new Set(L);D.sb=b;D.fly({room:room||null,sh:{p,d:D.far(b,az,el)},az,el,ms})}
function pick(o){   // o: набір або номер речі без варіантів
  const s=typeof o=='object'?o:K._slot(o);cur=s?{s}:{id:+o};mode='item';store('kv_h','1');$('hint').hidden=true;D.focus(null);
  const q=s?(s.fin?null:(s.act||[])[0]):D.nd.find(n=>n.id==o&&!n.pie),fin={fl:/living|kitchen|hall/.test(room)?room:'living',wl:/living|kitchen|hall/.test(room)?room:'living',fb:'bed',wb:'bed',ac:'bed',fs:'bath',bw:'bath',kf:'kitchen',ku:'kitchen',ct:'kitchen',dr:room=='bed'?'bed':'living'};room=s?.fin?fin[s.id]:s?.id=='tv'?'living':s?.id=='hd'?'kitchen':q?.r||q?.ref?.room||room||'living';if(!ROOM[room])room='living';
  if(s)K.select(s.id);else{K.select(null);draw()}D.pad=pad();
  if(s&&/^(fl|fb|fs|wl|wb)$/.test(s.id)){D.sl=null;const a=ang(room);D.fly({room,az:a[0],el:a[1],z:zr(room),ms:MS});return}
  const rm=room,{L,b}=what();if(!L.length)return;const t=best(L,b,rm);D.sl=new Set(L);D.sb=b;D.fly({room:rm,sh:t.sh,az:t.az,el:t.el,ms:MS})}
function best(L,b,rm){const s=cur.s;let f=s?FROM[s.id]:null;if(f==null&&s&&(s.wall||s.id=='tv'||s.id=='ward'))f=(s.T?s.T.a:s.M.a0)/R-90;if(f==null&&!s){const fr=D._front(D.ob.get(cur.id)||{n:[]});if(fr!=null)f=fr/R}
  const P=innerWidth<innerHeight,e0=P?40:32,C=[];if(f==null){const c=ang(rm)[0]/R;for(const o of[0,40,-40,80,-80,140])C.push([(c+o)*R,(e0+4)*R,1-Math.abs(o)*.0016])}else for(const o of[24,-24,46,-46,4])for(const e of[e0,e0+13])C.push([(f+o)*R,e*R,(1-Math.abs(o)*.002)*(e==e0?1:.93)]);return D.best(new Set(L),b,C,rm)}

/* ---------- натиски ---------- */
function tap(s,fin,q,x,y){if(mode=='parts')return parts(false);if(mode=='lay'||mode=='sty')return back();if(!q){if(cur)back();else if(room)goRoom('');return}
  const g=q.ref?.g,flat=q.wall||/floor|wall|ceil/.test(g||'')&&q.id!=9||q.fl;if(s)return cur?.s==s?null:pick(s);
  if(q.id==45)return goRoom(room=='bed'?'living':'bed');if(q.id==46)return goRoom(room=='bath'?'':'bath');
  if(fin&&!flat)return cur?.s==fin?null:pick(fin);
  if(flat){if(cur)return back();if(!room){const[u,v]=K._ray(x,y),n=u>406?(v<426?'bed':'bath'):v>506?'hall':v>325?'kitchen':'living';return goRoom(q.r=='bath'||q.r=='bed'?q.r:n)}if(fin)return pick(fin);return goRoom('')}
  if(cur?.id==q.id)return;pick(q.id)}
function hover(o,x,y){const t=$('tip');if(!o||phone()||cur||mode!='rooms'||D.go||D.tw||D.dr){t.hidden=true;return}const s=[...K.sl.values()].find(z=>z.ids?.includes(o.id)&&!z.fin),fin=!s&&[...K.sl.values()].find(z=>z.fin&&z.ids.includes(o.id)),flat=/floor|wall|ceil/.test(o.g||'');let n=s?s.n:fin?fin.n:o.n;if(flat&&!room){t.hidden=true;return}n=n.replace(/ у (вітальні, кухні й холі|спальні|санвузлі)$/,'');if(/^(Зовнішні стіни|Перегородки|Стеля)/.test(n)){t.hidden=true;return}t.textContent=n;t.hidden=false;t.style.transform=`translate(${Math.round(cl(x+16,4,st.clientWidth-t.offsetWidth-6))}px,${Math.round(cl(y+18,4,st.clientHeight-40))}px)`}
let sayT;function say(t){const e=$('say');e.textContent=t;e.hidden=false;clearTimeout(sayT);sayT=setTimeout(()=>e.hidden=true,3600)}

/* ---------- смуга внизу ---------- */
const IC={lay:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 3.5h17v17h-17zM13 3.5v9M3.5 12.5h13M13 16.5v4"/></svg>',sty:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h5v16H4zM9 9.5l5.5-5.5 3.6 3.6L9 16.7M12 13.8h8V20H6.5"/></svg>',x:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg>'};
const tile=(s,o)=>{const m=/style="([^"]*)"/.exec(K._tile(s,o,0));return m?m[1]:''},nm=s=>s.n.replace(/ у (вітальні, кухні й холі|спальні|санвузлі)$/,'');
let sum0=null;
function draw(){if(!ready)return;const N=Q.total(),b=$('sum');if(sum0!=null&&sum0!=N.sum){const d=$('dl');d.textContent=sg(N.sum-sum0);d.classList.add('on');clearTimeout(draw.t);draw.t=setTimeout(()=>d.classList.remove('on'),2600)}sum0=N.sum;b.textContent=grn(N.sum)+E+'грн';$('undo').hidden=!K.hist.length;store('kv_lv',Q.lv);strip();if(!$('ks').hidden)money(N);need=2}
function strip(){const y=bar.querySelector('.ro')?.scrollLeft||0,key=mode+(cur?.s?.id??cur?.id??''),act=document.activeElement?.closest?.('#bar [data-o],#bar [data-l],#bar [data-y],#bar [data-r]'),fk=act&&Object.entries(act.dataset)[0];let t='';
  if(mode=='rooms')t=`<div class="rw"><div class="rs" style="display:contents">${Object.entries(ROOM).filter(([k])=>k!='hall').map(([k,v])=>`<button type="button" data-r="${k}" aria-pressed="${k==room}">${v[0]}</button>`).join('')}</div><span class="sp"></span><button type="button" class="x" data-m="lay">${IC.lay}Розстановка</button><button type="button" class="x" data-m="sty">${IC.sty}Стиль</button></div>`;
  else if(mode=='lay'||mode=='sty'){const L=mode=='lay'?K.V.layouts:K.V.styles,on=mode=='lay'?K.S.lay:K.S.st,c=L.find(l=>l.id==on);t=`<div class="it"><div class="hd"><h2>${mode=='lay'?'Розстановка':'Стиль'}${c&&!phone()?`<small>${h(c.d)}</small>`:''}</h2><span class="sp"></span><button type="button" class="ok" data-a="back">Готово</button></div><div class="ro wide" role="radiogroup">${L.map(l=>`<button type="button" role="radio" data-${mode=='lay'?'l':'y'}="${l.id}" aria-checked="${l.id==on}"><i class="t" style="background-image:url(${K.base}i/v6_${mode}_${l.id}.webp)"></i><b>${h(l.n)}</b><em>${l.id==on?'зараз':''}</em></button>`).join('')}</div></div>`}
  else if(mode=='parts')t=`<div class="hd"><h2>${h(title())}<small>з чого складається</small></h2><span class="sp"></span><button type="button" class="ok" data-a="join">Зібрати</button></div>`;
  else if(cur?.s){const s=cur.s,O=K.options(s.id),o=K.opt(s,K.S.v[s.id]),can=!s.fin&&pieces().length>2;t=`<div class="it"><div class="hd"><h2>${h(nm(s))}<small>${h(o.size||o.n)}</small></h2><span class="sp"></span><span id="act">${can?'<button type="button" class="lk" data-a="parts">З чого складається</button>':''}${s.move?'<button type="button" class="lk" data-a="turn">Повернути</button>':''}</span><button type="button" class="ok" data-a="back">Готово</button></div>${O.length>1?`<div class="ro${s.fin?' sw':''}" role="radiogroup" aria-label="${h(nm(s))}">${O.map((q,i)=>`<button type="button" role="radio" data-o="${q.id}" aria-checked="${q.on}"${q.bad?' class="no"':''}><i class="t" style="${tile(s,s.opts[i])}"></i><b>${h(q.n)}</b><em>${q.on?'зараз':q.bad?'не стає тут':sg(q.d)}</em></button>`).join('')}</div>`:'<p class="nt">Цю річ можна пересунути або повернути.</p>'}</div>`}
  else if(cur){const o=D.by.get(cur.id)||{},c=Q.D.items[cur.id]&&!Q.D.items[cur.id].no?Q.calc(cur.id).sum:0;t=`<div class="hd"><h2>${h(o.n)}<small>${h(o.size||'')}</small></h2><span class="sp"></span><span id="act">${pieces().length>2?'<button type="button" class="lk" data-a="parts">З чого складається</button>':''}</span><button type="button" class="ok" data-a="back">Готово</button></div><p class="nt">${c?`У кошторисі ${grn(c)}${E}грн.`:''} Замінити цю річ поки не можна.</p>`}
  bar.innerHTML=t;const r=bar.querySelector('.ro');if(r){if(strip.k==key)r.scrollLeft=y;else{const c=r.querySelector('[aria-checked=true]');if(c)r.scrollLeft=c.offsetLeft-r.offsetLeft-(phone()?14:4)}}strip.k=key;if(fk)bar.querySelector(`[data-${fk[0]}="${fk[1]}"]`)?.focus({preventScroll:true});if(D)D.pad=pad()}
const title=()=>cur?.s?nm(cur.s):D.by.get(cur?.id)?.n||'',mainId=()=>cur?.s?(cur.s.nid??cur.s.ids?.[0]??cur.s.add):cur?.id;
const pieces=()=>{const O=D.ob.get(mainId());return O?[...new Set(O.n.filter(q=>!q.pie&&!q.rp&&q.pk!==null).map(q=>q.k))].filter(Boolean):[]};
function parts(on){if(on){mode='parts';D.sl=null;strip();D.pad=pad();D.focus(mainId())}else{mode='item';D.focus(null);strip();D.pad=pad();near()}need=3}
bar.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if('r'in d)return goRoom(d.r);if(d.m){mode=d.m;cur=null;room='';D.sl=null;K.select(null);const a=ang('');strip();D.fly({room:null,az:a[0],el:a[1],z:zr(''),ms:MS});return}
  if(d.o){K.wc=K._where(cur.s);await K.set(cur.s.id,d.o);if(cur?.s&&!cur.s.fin)near(650)}else if(d.l)await K.layout(d.l);else if(d.y)await K.style(d.y);else if(d.a=='back')back();else if(d.a=='parts')parts(true);else if(d.a=='join')parts(false);else if(d.a=='turn'){K.turn();setTimeout(()=>cur&&near(500),30)}});
$('undo').onclick=async()=>{await K.undo();if(cur?.s&&!cur.s.fin){if(K.S.on[cur.s.id])near(500);else back()}};
$('hint').onclick=()=>pick(K.sl.get('sofa'));
addEventListener('keydown',e=>{if(e.key=='Escape'){if(!$('ks').hidden)money(null);else if(mode=='parts')parts(false);else if(cur||mode!='rooms')back();else if(room)goRoom('')}});

/* ---------- кошторис: сума, рівень, кімнати ---------- */
const RN={living:'Вітальня',kitchen:'Кухня',bed:'Спальня',bath:'Санвузол',hall:'Хол'},op=new Set();
function money(N){const k=$('ks');if(!N){k.hidden=true;$('kv').classList.remove('kk');$('ko').setAttribute('aria-expanded',false);D.pad=pad();return}const y=k.scrollTop,hd=k.hidden;const f=document.activeElement?.closest?.('#ks [data-lv],#ks [data-rm]'),fk=f&&Object.entries(f.dataset)[0];
  k.innerHTML=`<div class="kh"><h2>Кошторис</h2><button type="button" data-a="x" aria-label="Закрити">${IC.x}</button></div><p class="big">${grn(N.sum)}${E}грн</p><p class="sm">Матеріали й речі ${grn(N.mat)}, роботи ${grn(N.work)}</p><div class="lv" role="radiogroup" aria-label="Рівень цін">${['Економ','Середній','Дорожчий'].map((n,i)=>`<button type="button" role="radio" data-lv="${i}" aria-checked="${i==Q.lv}">${n}<small>${grn((i==Q.lv?N:Q.total(i)).sum/1000)}${E}тис.</small></button>`).join('')}</div>${Object.entries(RN).map(([r,n])=>{const a=N.rows.filter(x=>x.room==r&&x.on&&x.sum),o=op.has(r);return`<div class="rm"><button type="button" data-rm="${r}" aria-expanded="${o}"><span>${n}</span>${grn(a.reduce((s,x)=>s+x.sum,0))}${E}грн</button>${o?`<ul>${a.sort((p,q)=>q.sum-p.sum).map(x=>{const g=x.lines.map(l=>Q.D.goods[l.g]).find(z=>z?.ok||z?.exact);return`<li><div><button type="button" data-i="${x.id}">${h(x.name)}</button>${g?`<br><a href="${h(g.url)}" target="_blank" rel="noopener">${h(g.shop)}: ${h(g.name)}</a>`:''}</div><b>${x.approx?'≈'+E:''}${grn(x.sum)}</b></li>`}).join('')}</ul>`:''}</div>`}).join('')}<p class="sm">Ціни орієнтовні, на ${Q.D.date.split('-').reverse().join('.')}. Без проводки, труб, опалення й доставки.</p><div class="ft"><button type="button" class="lk" data-a="link">Посилання на мій варіант</button>${K._st()!='l.two'?'<button type="button" class="lk" data-a="new">Почати спочатку</button>':''}</div>`;k.hidden=false;$('kv').classList.add('kk');k.scrollTop=y;$('ko').setAttribute('aria-expanded',true);D.pad=pad();if(fk)k.querySelector(`[data-${fk[0]}="${fk[1]}"]`)?.focus({preventScroll:true})}
$('ko').onclick=()=>$('ks').hidden?money(Q.total()):money(null);
$('ks').onclick=async e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if(d.lv)Q.level(['econom','mid','prem'][d.lv]);else if(d.rm){op.has(d.rm)?op.delete(d.rm):op.add(d.rm);money(Q.total())}else if(d.i){if(phone())money(null);const s=[...K.sl.values()].find(z=>z.fin?z.ids[0]==d.i:z.add==d.i||z.ids?.includes(+d.i));pick(s||+d.i)}else if(d.a=='x')money(null);else if(d.a=='new'){await K.reset();if(cur)back()}else if(d.a=='link'){try{await navigator.clipboard.writeText(K._url(K.state()));b.textContent='Скопійовано'}catch{b.textContent='Не вдалося скопіювати'}}};

/* ---------- підписи поверх 3D: підказка над диваном, частини розкладеної речі ---------- */
const lb=$('lb');
function marks(){const hn=$('hint');if(!hn.hidden){const s=K.sl.get('sofa'),p=D._pr([s.P.x,s.P.y,1.05]);hn.style.transform=`translate(${Math.round(p.x-hn.offsetWidth/2)}px,${Math.round(p.y-hn.offsetHeight-14)}px)`}
  if(mode!='parts'){if(lb.firstChild)lb.innerHTML='';marks.k='';return}const w=st.clientWidth,q=st.clientHeight,M=D.marks(phone()?5:6).filter(m=>m.k&&m.vis),key=M.map(m=>m.k).join();if(marks.k!=key){marks.k=key;lb.innerHTML='<svg></svg>'+M.map(m=>`<span>${h(D.name(m.id,m.k))}</span>`).join('');lb.firstChild.innerHTML=M.map(()=>'<line/><circle r="3.5"/>').join('')}
  const top=phone()?74:90,bot=q-bar.offsetHeight-20,L=M.map((m,i)=>({...m,e:lb.children[i+1],i})),half=[[],[]];for(const m of[...L].sort((a,b)=>a.x-b.x))half[half[0].length<Math.ceil(L.length/2)?0:1].push(m);half.forEach((Z,r)=>{Z.sort((a,b)=>a.y-b.y);const n=Z.length,g=phone()?46:58,y0=cl(Z.reduce((s,m)=>s+m.y,0)/(n||1)-(n-1)*g/2,top+20,Math.max(top+20,bot-(n-1)*g-20));Z.forEach((m,j)=>{const Y=y0+j*g,wd=m.e.offsetWidth,mx=phone()?8:Math.max(40,w*.12),X=r?w-mx-wd:mx;m.e.style.transform=`translate(${X.toFixed(1)}px,${(Y-14).toFixed(1)}px)`;const l=lb.firstChild.children[m.i*2],c=lb.firstChild.children[m.i*2+1];l.setAttribute('x1',r?X:X+wd);l.setAttribute('y1',Y);l.setAttribute('x2',m.x);l.setAttribute('y2',m.y);c.setAttribute('cx',m.x);c.setAttribute('cy',m.y)})})}
boot().catch(e=>{console.error(e);const l=$('ld');if(l)l.innerHTML='<p>Квартира не завантажилась. <button type="button" onclick="location.reload()">Спробувати ще раз</button></p>'});
