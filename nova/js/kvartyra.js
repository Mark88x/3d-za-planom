/* Сторінка «Приклад»: одна дія — натиснути річ, замінити, побачити суму. Полотно doll.js на весь екран, варіанти й гроші рахує konst.js + kosht.js,
   тут лише камера (кімната → річ → кімната) і одна нижня смуга, яка показує те, що потрібно саме зараз. */
import * as T from 'three';
import {Doll} from './doll.js';
import {Konst} from './konst.js';
import {Kosht,grn} from './kosht.js';
import {L as Tr,lang} from './lang.js';
const $=i=>document.getElementById(i),E='\u00a0',R=Math.PI/180,h=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),cl=(x,a,b)=>Math.min(b,Math.max(a,x));
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,small=Math.min(innerWidth,innerHeight)<700||matchMedia('(pointer:coarse)').matches&&innerWidth<1000,phone=()=>innerWidth<=760,MS=calm?0:800;
/* мова: назви речей і варіантів лежать у даних українською, тут вони перекладаються словником сторінки; розміри — за словами й одиницями */
const uk=lang=='uk',UAH=uk?'грн':'UAH',lc=t=>lang=='de'?t:t.toLowerCase(),cap=t=>t[0].toUpperCase()+t.slice(1),lk=u=>(uk?'':lang+'/')+u;
const NM=t=>{if(uk||!t)return t||'';const a=Tr(t);if(a!=t)return a;const i=t.indexOf(', ');return i<0?t:Tr(t.slice(0,i))+', '+(q=>lang=='de'?q:q[0].toLowerCase()+q.slice(1))(Tr(cap(t.slice(i+2))))};
const WD=['два полотна','низ на висоті','діаметр','висота','абажур','плафон','підвіс','виліт','куля','кулі','набір','предметів','предмети','тумба','полиця','стільці','штук','два по'].sort((a,b)=>b.length-a.length);
const SZ=t=>{if(uk||!t)return t||'';const a=Tr(t);if(a!=t)return a;let q=t;for(const w of WD)q=q.replaceAll(w,Tr(w));if(lang=='en')q=q.replace(/(\d),(?=\d)/g,'$1.');return q.replace(/см/g,'cm').replace(/м²/g,'m²').replace(/(\d) м(?![а-я])/g,'$1 m')};
const sg=v=>Math.round(v)?(v>0?'+':'−')+E+grn(Math.abs(v))+E+UAH:Tr('ціна та сама'),store=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch{return null}};
/* кімнати: з якого боку дивитись (азимут, нахил) на широкому й на вузькому екрані */
const ROOM={'':['Уся',-121,47,-121,54],living:['Вітальня',-158,38,-158,48],kitchen:['Кухня',-28,38,-28,46],bed:['Спальня',-160,42,-160,50],bath:['Санвузол',-112,44,-112,52],hall:['Хол',62,48,62,54]};
const LIGHT={rel:24,alt:26,hv:[1,1],lamp:0,col:{}};
const st=$('st'),bar=$('bar');let D,K,Q,W=0,H=0,room='',mode='rooms',cur=null,busy=0,need=1,last=0;   // cur: {s: набір конструктора} або {id: річ без варіантів}

/* ---------- завантаження з чесним поступом ---------- */
{const f0=window.fetch.bind(window),ALL=4.6e6;let got=0;const up=()=>{const b=$('ld')?.querySelector('b');if(b)b.style.width=cl(3+got/ALL*95,3,98)+'%'};window.fetch=async(u,o)=>{const r=await f0(u,o);if(!r.ok||!r.body||!/\/(d|i)\//.test(String(u.url||u)))return r;return new Response(r.body.pipeThrough(new TransformStream({transform(c,k){got+=c.length;up();k.enqueue(c)}})),{status:r.status,headers:r.headers})}}
async function boot(){
  const r=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance'});r.setPixelRatio(1);r.toneMapping=T.AgXToneMapping;r.setScissorTest(true);const cv=r.domElement;cv.tabIndex=0;cv.setAttribute('aria-label',Tr('Квартира в 3D. Стрілки крутять, плюс і мінус наближають'));st.prepend(cv);
  const base=new URL('../',import.meta.url).href;D=new Doll(r,small,base+'d/');D.free=true;D.solo=true;D.auto=false;size();D.attach(cv);D.W=cv.clientWidth;D.H=cv.clientHeight;
  const O=fetch(base+'i/objects.json').then(q=>q.json());Q=new Kosht(null,{objects:await O});const lv=store('kv_lv');if(['0','1','2'].includes(lv))Q.lv=+lv;
  K=new Konst(D,Q,null,{objects:await O,on:{draw,tap,say,still:true}});D.on.hover=hover;let bw=0;D.post=U=>{bw+=((room=='bath'?1:0)-bw)*.06;U.gain.value*=1+.34*bw};   // санвузол без вікна: трохи більша витримка
  await K.load();D.theme(dark());const a=ang('');D.pad=pad();D.pd=[...D.pad];D.fly({room:null,az:a[0],el:a[1],z:zr(''),ms:0});bar.hidden=false;$('pr').hidden=false;$('ctl').hidden=$('no').hidden=false;ready=1;pins();draw();D.pad=D.pd=pad();
  requestAnimationFrame(loop);setTimeout(()=>{cv.classList.add('on');$('po').classList.add('off');$('ld').classList.add('off');setTimeout(()=>{$('po').remove();$('ld').remove()},500);if(!store('kv_h7'))$('hint').hidden=false},60);
  cv.addEventListener('keydown',e=>{const t={ArrowLeft:[-15,0],ArrowRight:[15,0],ArrowUp:[0,8],ArrowDown:[0,-8]}[e.key];if(t){e.preventDefault();D.turn(...t);need=1}else if('+=-'.includes(e.key)){D.zoom(e.key=='-'?1.15:1/1.15);need=1}});cv.addEventListener('pointermove',e=>{if(e.pointerType!='mouse'||e.buttons)return;const b=cv.getBoundingClientRect(),p=pinAt(e.clientX-b.left,e.clientY-b.top,24);if(p!=pinH){pinH?.e.classList.remove('on');(pinH=p)?.e.classList.add('on')}if(p){cv.style.cursor='pointer';lab(Tr('Замінити: {n}',{n:lc(p.n)}),e.clientX-b.left,e.clientY-b.top)}});
  cv.addEventListener('pointerdown',()=>{$('tip').hidden=true});cv.addEventListener('pointerleave',()=>{$('tip').hidden=true});
  window.kv={D,K,Q,room:goRoom,pick,get s(){return{room,mode,cur:cur?.s?.id??cur?.id??null}}}}
let ready=0;const dark=()=>document.documentElement.dataset.theme=='dark';addEventListener('theme',()=>{if(ready){D.theme(dark(),260);need=4}});
const zr=r=>innerWidth<innerHeight?1:r?.86:.93;   // на широкому екрані квартира може трохи заходити за поля
const ang=r=>{const a=ROOM[r]||ROOM[''],p=innerWidth<innerHeight;return[a[p?3:1]*R,a[p?4:2]*R]};
/* плавність: якщо в русі кадри йдуть повільно, картинка в русі дрібніша, а коли спинилась, знову повна */
let qf=1,ql=1,qe=16,qn=0,qt=0;
function plav(t,raw){if(D._mv&&!D.tr){qt=t;if(qf!=ql){qf=ql;size();qe=16;return}if(raw<250)qe+=(raw-qe)*.2;if(qe>21&&ql>.5&&++qn>4){ql=Math.max(.5,ql*.8);qf=ql;size();qe=16;qn=0}}else if(qf<1&&t-qt>180){qf=1;size()}}
function size(){const w=st.clientWidth,q=st.clientHeight,k=qf*Math.min(devicePixelRatio||1,Math.sqrt((small?1.25e6:2.3e6)/(w*q)),2);W=Math.round(w*k);H=Math.round(q*k);D.r.setSize(W,H,false);D.W=w;D.H=q;need=3}
/* яку частку полотна закривають верх, панель і смуга: квартира вписується в решту */
function pad(){const w=st.clientWidth,q=st.clientHeight,b=bar.hidden?0:st.getBoundingClientRect().bottom-bar.getBoundingClientRect().top,ks=!$('ks').hidden&&!phone()?440:0,t=$('top');return[(phone()?t.offsetTop+t.offsetHeight+8:74)/q,ks/w,(b+(phone()&&mode!='item'?52:0))/q,0]}
let lt=0;
function loop(t){requestAnimationFrame(loop);const raw=t-lt,dt=Math.min(.05,raw/1000);lt=t;if(document.hidden)return;plav(t,raw);if(hold)spin(dt,t);const mv=D.moving||K.an.length||K.dg;if((D.go||D.tw||cur)&&!$('tip').hidden)$('tip').hidden=true;if(mv||need>0){need--;D.draw(LIGHT,W,H,D.el);marks()}else D.last=0}
addEventListener('resize',()=>{if(!D||!ready)return;size();D.pad=pad();if(D.sh)near(0);need=4});

/* ---------- камера: кімната ⇄ річ ---------- */
function goRoom(r,ms=MS){hideTip();if(r)$('hint').hidden=true;r=ROOM[r]?r:'';room=r;cur=null;mode='rooms';D.sl=null;D.focus(null);K.select(null);pins();D.pad=pad();const a=ang(r);D.fly({room:r||null,az:a[0],el:a[1],z:zr(r),ms})}
const back=()=>goRoom(room);
/* що саме показати: вузли речі й коробка навколо них */
function what(){if(cur.s){const s=cur.s;if(s.fin){let L=s.nodes;if(s.id=='dr')L=L.filter(q=>(q.id==73)==(room=='bed'));return{L,b:K.box(L)}}let L=s.act;if(!L?.length)L=D.nd.filter(q=>q.vr&&q.ks==s&&!q.rp);const F=s.id=='bed'?L.filter(q=>q.id<63||q.vr):s.id=='chest'?L:L;return{L,b:K.box(F,s.T)}}const L=D.nd.filter(q=>q.id==cur.id&&!q.pie&&!q.rp);return{L,b:K.box(L)}}
const hideTip=()=>{$('tip').hidden=true};
const FROM={kf:0,ku:0,ct:0,hd:0,dr:-90,ac:180,bw:-150};
function near(ms=MS){const{L,b}=what();if(!L.length)return;const az=D.go?D.go.a1:D.c.az,el=D.go?D.go.e1:D.c.el,p=[0,1,2].map(i=>(b[i]+b[i+3])/2);D.sl=new Set(L);D.sb=b;D.fly({room:room||null,sh:{p,d:D.far(b,az,el)},az,el,ms})}
/* після заміни камера стоїть на місці; під'їжджає лише тоді, коли нова річ не вміщається між верхом і смугою, і вже після переходу */
function refit(){const s=cur.s,{L:N,b}=what();if(!N.length)return;D.sl=new Set(N);D.sb=b;const p=D.pad||[0,0,0,0],w=D.W,q=D.H;let out=false;for(let i=0;i<8;i++){const c=D._pr([b[i&1?3:0],b[i&2?4:1],b[i&4?5:2]]);if(c.x<p[3]*w-6||c.x>w*(1-p[1])+6||c.y<p[0]*q-26||c.y>q*(1-p[2])+10)out=true}if(out)setTimeout(function f(){if(D.tr)return setTimeout(f,60);if(cur?.s==s&&!D.dr)near(700)},120)}
function pick(o){   // o: набір або номер речі без варіантів
  const s=typeof o=='object'?o:K._slot(o);cur=s?{s}:{id:+o};mode='item';store('kv_h7','1');$('hint').hidden=true;D.focus(null);hideTip();
  const q=s?(s.fin?null:(s.act||[])[0]):D.nd.find(n=>n.id==o&&!n.pie),fin={fl:/living|kitchen|hall/.test(room)?room:'living',wl:/living|kitchen|hall/.test(room)?room:'living',fb:'bed',wb:'bed',ac:'bed',fs:'bath',bw:'bath',kf:'kitchen',ku:'kitchen',ct:'kitchen',dr:room=='bed'?'bed':'living'};room=s?.fin?fin[s.id]:s?.id=='tv'?'living':s?.id=='hd'?'kitchen':q?.r||q?.ref?.room||room||'living';if(!ROOM[room])room='living';
  if(s)K.select(s.id);else{K.select(null);draw()}pins();D.pad=pad();
  if(s&&/^(fl|fb|fs|wl|wb)$/.test(s.id)){D.sl=null;const a=ang(room);D.fly({room,az:a[0],el:a[1],z:zr(room),ms:MS});return}
  const rm=room,{L,b}=what();if(!L.length)return;const t=best(L,b,rm);D.sl=new Set(L);D.sb=b;D.fly({room:rm,sh:t.sh,az:t.az,el:t.el,ms:MS})}
function best(L,b,rm){const s=cur.s;let f=s?FROM[s.id]:null;if(f==null&&s&&(s.wall||s.id=='tv'||s.id=='ward'))f=(s.T?s.T.a:s.M.a0)/R-90;if(f==null&&!s){const fr=D._front(D.ob.get(cur.id)||{n:[]});if(fr!=null)f=fr/R}
  const P=innerWidth<innerHeight,e0=P?40:32,C=[];if(f==null){const c=ang(rm)[0]/R;for(const o of[0,40,-40,80,-80,140])C.push([(c+o)*R,(e0+4)*R,1-Math.abs(o)*.0016])}else for(const o of[24,-24,46,-46,4])for(const e of[e0,e0+13])C.push([(f+o)*R,e*R,(1-Math.abs(o)*.002)*(e==e0?1:.93)]);return D.best(new Set(L),b,C,rm)}

/* ---------- натиски ---------- */
let t2=0,p2=[0,0],rm2=null,later=0;
const roomAt=(q,x,y)=>{const g=K._ray(x,y),[u,v]=g;return q?.r=='bath'||q?.r=='bed'?q.r:u>406?(v<426?'bed':'bath'):v>506?'hall':v>325?'kitchen':'living'};
function tap(s,fin,q,x,y){const now=performance.now(),two=now-t2<380&&Math.hypot(x-p2[0],y-p2[1])<30;t2=two?0:now;p2=[x,y];clearTimeout(later);{const e=$('hint');if(!e.hidden){const b=e.getBoundingClientRect(),o=st.getBoundingClientRect();if(x>b.left-o.left&&x<b.right-o.left&&y>b.top-o.top&&y<b.bottom-o.top)return pick(K.sl.get('sofa'))}}
  if(two){if(rm2&&(cur||room!=rm2))goRoom(rm2);return}rm2=q?roomAt(q,x,y):null;   // подвійний натиск наближає кімнату
  const p=mode=='rooms'&&pinAt(x,y,24);if(p)return pick(p.s);if(mode=='sty')return back();if(!q){if(cur)back();else if(room)goRoom('');return}
  const g=q.ref?.g,flat=q.wall||/floor|wall|ceil/.test(g||'')&&q.id!=9||q.fl;
  if(!room&&!cur){if(s&&K.options(s.id).length>1)return pick(s);if(fin&&!flat)return pick(fin);return goRoom(roomAt(q,x,y))}
  if(s)return cur?.s==s?null:pick(s);if(fin&&!flat)return cur?.s==fin?null:pick(fin);
  if(flat||q.id==45||q.id==46)return cur?back():fin?void(later=setTimeout(()=>pick(fin),390)):null;
  if(cur?.id!=q.id)pick(q.id)}
function lab(n,x,y){const t=$('tip');t.textContent=n;t.hidden=false;t.style.transform=`translate(${Math.round(cl(x+16,4,st.clientWidth-t.offsetWidth-6))}px,${Math.round(cl(y+18,4,st.clientHeight-40))}px)`}
function hover(o,x,y){if(pinH)return;if(!o||phone()||cur||mode!='rooms'||D.go||D.tw||D.dr)return hideTip();const s=[...K.sl.values()].find(z=>z.ids?.includes(o.id)&&!z.fin),fin=!s&&[...K.sl.values()].find(z=>z.fin&&z.ids.includes(o.id)),flat=/floor|wall|ceil/.test(o.g||'');const n=(s?s.n:fin?fin.n:o.n).replace(/ у (вітальні, кухні й холі|спальні|санвузлі)$/,'');if(flat&&!room||/^(Зовнішні стіни|Перегородки|Стеля)/.test(n))return hideTip();lab(NM(n),x,y)}

/* ---------- мітки «+» на речах, які можна замінити ---------- */
const PIN={'':['sofa','bed','table','tv','kf','bw','rug','dr','lamp','ward'],living:['sofa','tv','rug','dr','lamp','wl','fl'],kitchen:['table','kf','ku','ct','pend','tv','fl'],bed:['bed','ward','ac','fb','dr'],bath:['bw','fs']},SPOT={fl:[[2.9,-4.35,.02],[3.35,-2.95,.02],[1.0,-2.95,.02]],wl:[[4.02,-3.0,1.75],[4.02,-2.35,1.9]],fb:[[5.2,-3.75,.02]],fs:[[5.6,-5.2,.02]],ku:[[.45,-4.0,2.0]]};
let PL=[],pinH=null,pinT=0;const pn=$('pins');
function pins(){pinH=null;const L=mode=='rooms'?(PIN[room]||[]).map(i=>K.sl.get(i)).filter(s=>s&&(s.fin||K.S.on[s.id]!==0&&K.S.on[s.id]!==false)&&K.options(s.id).length>1):[];pn.innerHTML=L.map(s=>`<button type="button" data-p="${s.id}" aria-label="${h(Tr('Замінити: {n}',{n:lc(nm(s))}))}"><i></i></button>`).join('');PL=L.map((s,i)=>({s,n:nm(s),e:pn.children[i],v:0}));pinT=0;need=4}
pn.onclick=e=>{const b=e.target.closest('button');if(b)pick(K.sl.get(b.dataset.p))};
function pinAt(x,y,r){let m=null,d=r;for(const p of PL)if(p.v){const q=Math.hypot(p.x-x,p.y-y);if(q<d){d=q;m=p}}return m}
function pinMove(){if(!PL.length)return;const now=performance.now(),fly=D.go&&!hold||D.tw;pn.classList.toggle('go',!!fly);const chk=!fly&&(now-pinT>150||!D.moving);let B,R0;if(chk){pinT=now;B=D._blocks(new Set(),[9,9,9,9,9,9],D.room);const o=st.getBoundingClientRect();R0=[...document.querySelectorAll('#top>*,#ctl,#bar,#hint,#ks,#no')].filter(e=>e.offsetParent!==null&&!e.hidden).map(e=>{const b=e.getBoundingClientRect();return[b.left-o.left-20,b.top-o.top-20,b.right-o.left+20,b.bottom-o.top+20]})}
  const T=[];for(const p of PL){const s=p.s;let N=s.fin?s.nodes:s.act;if(s.id=='kf')N=N.filter(q=>q.id==20);if(s.id=='ct')N=N.filter(q=>q.id==21);if(s.id=='dr')N=N.filter(q=>(q.id==73)==(room=='bed'));if(!N?.length){p.v=0;p.e.className='no';continue}const b=SPOT[s.id]?null:K.box(N,s.T),o=new Set(N),m=b&&[(b[0]+b[3])/2,(b[1]+b[4])/2],C=s.id=='fl'&&room=='living'?SPOT.fl.slice(1):SPOT[s.id]||(s.id=='bed'?[[...m,.62],[b[3]-.35,m[1],.75],[b[3]-.35,b[4]-.4,.75]]:s.id=='rug'?[[...m,.03],[m[0],b[1]+.3,.03],[b[0]+.3,m[1],.03]]:[[...m,s.id=='sofa'?.6:s.id=='pend'?b[2]+.12:s.id=='lamp'?b[5]-.15:s.id=='table'?.8:(b[2]+b[5])/2]]);let ok=false;if(chk){const i=C.findIndex(c=>D.sees(c,o,B));ok=i>=0;p.i=Math.max(0,i)}const c=C[p.i||0],q=D._pr(c);p.x=q.x;p.y=q.y;
    if(chk){const W=st.clientWidth,H=st.clientHeight,nd=N.find(n=>n.vs>.3);p.v=nd&&q.z<1&&q.x>24&&q.y>24&&q.x<W-24&&q.y<H-24&&!R0.some(r=>q.x>r[0]&&q.x<r[2]&&q.y>r[1]&&q.y<r[3])&&!T.some(t=>Math.hypot(t.x-q.x,t.y-q.y)<50)&&ok&&T.length<8?1:0;if(p.v)T.push(p);p.e.className=p.v?p==pinH?'on':'':'no'}p.e.style.transform=`translate(${(q.x-24).toFixed(1)}px,${(q.y-24).toFixed(1)}px)`}}

/* ---------- кнопки керування: коротко — крок, утримати — плавно ---------- */
let hold=null;const TW=(da,kz)=>{const c=D.c,z=cl((D.go?D.go.z1:c.z)*kz,.4,1.25),a=(D.go?D.go.a1:c.az)+da;D.go={t:0,ms:calm?1:380,a0:c.az,a1:a,e0:c.el,e1:c.el,z0:c.z,z1:z};need=3},ACT={l:[1,0],r:[-1,0],i:[0,-1],o:[0,1]};
const step=k=>{const[a,z]=ACT[k];TW(a*30*R,z?z<0?.78:1/.78:1)};
function spin(dt,t){if(t-hold.t<230)return;hold.f=Math.min(1,(hold.f||0)+dt*4);const[a,z]=ACT[hold.k];D.go=null;D.c.az+=a*75*R*dt*hold.f;if(z)D.zoom(Math.exp(z*1.1*dt*hold.f));need=2}
$('ctl').addEventListener('pointerdown',e=>{const b=e.target.closest('button');if(!b||e.button>0||!ACT[b.dataset.c])return;try{b.setPointerCapture(e.pointerId)}catch{}hold={k:b.dataset.c,t:performance.now()};$('hint').hidden=true});
for(const n of['pointerup','pointercancel','lostpointercapture'])$('ctl').addEventListener(n,e=>{if(!hold)return;const q=hold;hold=null;need=3;if(n=='pointerup'&&performance.now()-q.t<230)step(q.k)});
$('ctl').addEventListener('click',e=>{const k=e.target.closest('button')?.dataset.c;if(k=='a')goRoom('');else if(k&&!e.detail)step(k)});$('ctl').addEventListener('contextmenu',e=>e.preventDefault());

let sayT;function say(t,o){const e=$('say');e.textContent=!uk&&o?.no?Tr('{n}: тут не стає. Спершу звільніть місце.',{n:NM(o.no)}):t;e.hidden=false;clearTimeout(sayT);sayT=setTimeout(()=>e.hidden=true,3600)}

/* ---------- смуга внизу ---------- */
const IC={sty:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h5v16H4zM9 9.5l5.5-5.5 3.6 3.6L9 16.7M12 13.8h8V20H6.5"/></svg>',x:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg>'};
const tile=(s,o)=>{const m=/style="([^"]*)"/.exec(K._tile(s,o,0));return m?m[1]:''},nm=s=>NM(s.n.replace(/ у (вітальні, кухні й холі|спальні|санвузлі)$/,''));
let sum0=null;
/* та сама смуга з новими словами: міняємо лише те, що справді інше, тож картинки варіантів не перемальовуються */
function morph(el,t){const n=el.cloneNode(false);n.innerHTML=t;const go=(a,b)=>{const A=[...a.childNodes],B=[...b.childNodes];if(A.length!=B.length||A.some((x,i)=>x.nodeName!=B[i].nodeName)){a.replaceChildren(...B);return}A.forEach((x,i)=>{const y=B[i];if(x.nodeType==3){if(x.data!=y.data)x.data=y.data;return}for(const q of[...x.attributes])if(!y.hasAttribute(q.name))x.removeAttribute(q.name);for(const q of y.attributes)if(x.getAttribute(q.name)!=q.value)x.setAttribute(q.name,q.value);go(x,y)})};go(el,n)}

function draw(){if(!ready)return;const N=Q.total(),b=$('sum');if(sum0!=null&&sum0!=N.sum){const d=$('dl');d.textContent=sg(N.sum-sum0);d.classList.add('on');clearTimeout(draw.t);draw.t=setTimeout(()=>d.classList.remove('on'),2600)}sum0=N.sum;b.textContent=grn(N.sum)+E+UAH;store('kv_lv',Q.lv);strip();if(!$('ks').hidden)money(N);need=2}
function strip(){const y=bar.querySelector('.ro')?.scrollLeft||0,key=mode+(cur?.s?.id??cur?.id??''),act=document.activeElement?.closest?.('#bar [data-o],#bar [data-y],#bar [data-r]'),fk=act&&Object.entries(act.dataset)[0];let t='';
  if(mode=='rooms')t=`<div class="rw"><div class="rs">${Object.entries(ROOM).filter(([k])=>k&&k!='hall').map(([k,v])=>`<button type="button" data-r="${k}" aria-pressed="${k==room}">${Tr(v[0])}</button>`).join('')}</div><span class="sp"></span><button type="button" class="x" data-m="sty">${IC.sty}${Tr('Стиль')}</button></div>`;
  else if(mode=='sty'){const L=K.V.styles,on=K.S.st,c=L.find(l=>l.id==on);t=`<div class="it"><div class="hd"><h2>${Tr('Стиль')}${c&&!phone()?`<small>${h(Tr(c.d))}</small>`:''}</h2><span class="sp"></span><button type="button" class="ok" data-a="back">${Tr('Готово')}</button></div><div class="ro wide" role="radiogroup">${L.map(l=>`<button type="button" role="radio" data-y="${l.id}" aria-checked="${l.id==on}"><i class="t" style="background-image:url(${K.base}i/v6_${mode}_${l.id}.webp)"></i><b>${h(Tr(l.n))}</b><em>${l.id==on?Tr('зараз'):''}</em></button>`).join('')}</div></div>`}
  else if(cur?.s){const s=cur.s,O=K.options(s.id),o=K.opt(s,K.S.v[s.id]);t=`<div class="it"><div class="hd"><h2>${h(nm(s))}<small>${h(o.size?SZ(o.size):Tr(o.n))}</small></h2><span class="sp"></span><button type="button" class="ok" data-a="back">${Tr('Готово')}</button></div>${O.length>1?`<div class="ro${s.fin?' sw':''}" role="radiogroup" aria-label="${h(nm(s))}">${O.map((q,i)=>`<button type="button" role="radio" data-o="${q.id}" aria-checked="${q.on}"${q.bad?' class="no"':''}><i class="t" style="${tile(s,s.opts[i])}"></i><b>${h(Tr(q.n))}</b><em>${q.on?Tr('зараз'):q.bad?Tr('не стає тут'):sg(q.d)}</em></button>`).join('')}</div>`:`<p class="nt">${Tr('У прикладі цю річ не змінюємо.')}</p>`}</div>`}
  else if(cur){const o=D.by.get(cur.id)||{},c=Q.D.items[cur.id]&&!Q.D.items[cur.id].no?Q.calc(cur.id).sum:0;t=`<div class="hd"><h2>${h(NM(o.n))}<small>${h(SZ(o.size))}</small></h2><span class="sp"></span><button type="button" class="ok" data-a="back">${Tr('Готово')}</button></div><p class="nt">${c?Tr('У кошторисі {n}.',{n:grn(c)+E+UAH}):''} ${Tr('У прикладі цю річ не змінюємо.')}</p>`}
  $('kv').classList.toggle('im',mode!='rooms');if(strip.k==key)morph(bar,t);else bar.innerHTML=t;$('kv').style.setProperty('--bh',bar.offsetHeight+'px');const r=bar.querySelector('.ro');if(r){if(strip.k==key)r.scrollLeft=y;else{const c=r.querySelector('[aria-checked=true]');if(c)r.scrollLeft=c.offsetLeft-r.offsetLeft-(phone()?14:4)}}const same=strip.k==key;strip.k=key;if(fk)bar.querySelector(`[data-${fk[0]}="${fk[1]}"]`)?.focus({preventScroll:true});if(D&&!same)D.pad=pad()}   // та сама смуга з іншим текстом камеру не зсуває
bar.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if('r'in d)return goRoom(d.r);if(d.m){mode=d.m;cur=null;room='';pins();hideTip();$('hint').hidden=true;D.sl=null;K.select(null);const a=ang('');strip();D.fly({room:null,az:a[0],el:a[1],z:zr(''),ms:MS});return}
  if(d.o){const s=cur.s;await K.set(s.id,d.o);if(cur?.s==s&&!s.fin)refit()}else if(d.y)await K.style(d.y);else if(d.a=='back')back();});
$('no').onclick=()=>{const e=$('no');e.setAttribute('aria-expanded',e.classList.toggle('on'))};
$('hint').onclick=()=>pick(K.sl.get('sofa'));
addEventListener('keydown',e=>{if(e.key=='Escape'){if(!$('ks').hidden)money(null);else if(cur||mode!='rooms')back();else if(room)goRoom('')}});

/* ---------- кошторис: сума, рівень, кімнати ---------- */
const RN=Object.fromEntries(['living','kitchen','bed','bath','hall'].map(k=>[k,Tr(ROOM[k][0])])),TH=v=>Tr('{n} тис.',{n:grn(v/1000)}).replace(' ',E),op=new Set();
function money(N){need=4;const k=$('ks');if(!N){k.hidden=true;$('kv').classList.remove('kk');$('ko').setAttribute('aria-expanded',false);D.pad=pad();return}const y=k.scrollTop,hd=k.hidden;const f=document.activeElement?.closest?.('#ks [data-lv],#ks [data-rm]'),fk=f&&Object.entries(f.dataset)[0];
  const t=`<div class="kh"><h2>${Tr('Кошторис')}</h2><button type="button" data-a="x" aria-label="${Tr('Закрити')}">${IC.x}</button></div><p class="big">${grn(N.sum)}${E}${UAH}</p><p class="ex">${Tr('Це приклад. Для вашої квартири порахуємо за її розмірами.')}</p><p class="sm">${Tr('Матеріали й речі {a}, роботи {b}',{a:grn(N.mat),b:grn(N.work)})}</p><div class="lv" role="radiogroup" aria-label="${Tr('Рівень цін')}">${['Економ','Середній','Дорожчий'].map((n,i)=>`<button type="button" role="radio" data-lv="${i}" aria-checked="${i==Q.lv}">${Tr(n)}<small>${TH((i==Q.lv?N:Q.total(i)).sum)}</small></button>`).join('')}</div>${Object.entries(RN).map(([r,n])=>{const a=N.rows.filter(x=>x.room==r&&x.on&&x.sum),o=op.has(r);return`<div class="rm"><button type="button" data-rm="${r}" aria-expanded="${o}"><span>${n}</span>${grn(a.reduce((s,x)=>s+x.sum,0))}${E}${UAH}</button>${o?`<ul>${a.sort((p,q)=>q.sum-p.sum).map(x=>{const g=Q._thing(x),T=g&&(g.match=='ні'?`<small lang="uk">${h(g.name)}</small>`:`${g.match=='так'?'':`<small>${Tr('Схоже:')} </small>`}<a href="${h(g.url)}" target="_blank" rel="noopener"${uk?'':' lang="uk"'}>${h(g.name)}, ${h(g.shop)}</a>`);return`<li><div><button type="button" data-i="${x.id}">${h(NM(x.name))}</button>${T?`<p>${T}</p>`:''}</div><b>${x.approx?'≈'+E:''}${grn(x.sum)}</b></li>`}).join('')}</ul>`:''}</div>`}).join('')}<p class="sm">${Tr('Ціни орієнтовні, на {d}. Без проводки, труб, опалення й доставки.',{d:Q.D.date.split('-').reverse().join('.')})}${uk?'':' '+Tr('Товари з українських магазинів, назви українською.')}</p><a class="go" href="${lk('index.html#zamovyty')}">${Tr('Замовити свою')}</a>${K._st()!='l.two'?`<button type="button" class="lk" data-a="new">${Tr('Повернути початковий вигляд')}</button>`:''}`;if(hd)k.innerHTML=t;else morph(k,t);k.hidden=false;$('kv').classList.add('kk');k.scrollTop=y;$('ko').setAttribute('aria-expanded',true);D.pad=pad();if(fk)k.querySelector(`[data-${fk[0]}="${fk[1]}"]`)?.focus({preventScroll:true})}
$('ko').onclick=()=>$('ks').hidden?money(Q.total()):money(null);
$('ks').onclick=async e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if(d.lv)Q.level(['econom','mid','prem'][d.lv]);else if(d.rm){op.has(d.rm)?op.delete(d.rm):op.add(d.rm);money(Q.total())}else if(d.i){if(phone())money(null);const s=[...K.sl.values()].find(z=>z.fin?z.ids[0]==d.i:z.add==d.i||z.ids?.includes(+d.i));pick(s||+d.i)}else if(d.a=='x')money(null);else if(d.a=='new'){await K.reset();if(cur)back()}};

/* ---------- те, що їде поверх 3D: перша підказка й мітки ---------- */
function marks(){const hn=$('hint');if(!hn.hidden){const s=K.sl.get('sofa'),p=D._pr([s.P.x,s.P.y,.6]);hn.style.transform=`translate(${Math.round(cl(p.x-hn.offsetWidth/2,8,Math.max(8,st.clientWidth-hn.offsetWidth-8)))}px,${Math.round(p.y-hn.offsetHeight-26)}px)`;hn.style.opacity=D.go||D.tw?0:1}pinMove()}
boot().catch(e=>{console.error(e);const l=$('ld');if(l)l.innerHTML=`<p>${Tr('Квартира не завантажилась.')} <button type="button" onclick="location.reload()">${Tr('Спробувати ще раз')}</button></p>`});
