/* remont.js: сторінка «Ремонт». Рахунок робить remont-rah.js, тут лише те, що бачить і натискає людина: план, кімнати, роботи, порядок, покупки.
   Увесь вибір лежить в одному об'єкті S; після кожної зміни draw() рахує все наново (кілька мілісекунд) і перемальовує розділи.
   S зберігається в браузері й у посиланні (#r=…), позначки «купив» лише в браузері. */
import * as R from './remont-rah.js';
import {grn} from './kosht.js';
const {WORK,WK,SRC,KIND,LV}=R,$=s=>document.querySelector(s),E='\u00a0',f2=v=>R.fmt(v),f1=v=>R.fmt(v,1);
const h=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const nb=s=>h(s).replace(/(\d) (?=\d{3}(?!\d)|[×%]|(?:см|мм|мм²|м|м²|кг|л|т|грн|шт|годин|днів|діб)(?![а-яіїє]))/g,'$1'+E).replace(/× (?=\d)/g,'×'+E);
const PF={пачок:['пачка','пачки'],рулонів:['рулон','рулони'],відер:['відро','відра'],листів:['лист','листи'],штук:['штука','штуки'],мішків:['мішок','мішки'],каністр:['каністра','каністри'],метрів:['метр','метри'],комплектів:['комплект','комплекти'],
  тижнів:['тиждень','тижні'],днів:['день','дні'],діб:['доба','доби'],годин:['година','години'],робіт:['робота','роботи'],кімнат:['кімната','кімнати'],позицій:['позиція','позиції']};
const pl=(n,w)=>{const k=w.split(' ')[0],f=PF[k];if(!f)return w;const a=n%10,b=n%100;return (n%1?f[1]:a===1&&b!==11?f[0]:a>1&&a<5&&(b<12||b>14)?f[1]:k)+w.slice(k.length)};
const np=(n,w)=>f1(n)+E+pl(n,w),uah=v=>grn(v)+E+'грн',link=(s,t)=>`<a href="${h(s.u)}" target="_blank" rel="noopener">${h(t||s.n)}</a>`;
const BN={90:'Ванна',92:'Скляна шторка',93:'Душова стійка',94:'Змішувач для ванни',98:'Тумба',99:'Умивальник',100:'Змішувач для умивальника',101:'Дзеркало зі світлом',104:'Унітаз з інсталяцією'};
const LIGHT=['far','pli','meb'],DN=['Легко','Треба навчитись','Краще не братись'],MON=['січня','лютого','березня','квітня','травня','червня','липня','серпня','вересня','жовтня','листопада','грудня'];
const DEF=()=>({lv:1,h:2.7,rooms:R.zrazok(),on:{vh:0,meb:0,teh:0},san:{},who:{},me:{sp:2,ppl:1,day:0},rz:10,rzo:1,st:'',ex:1});
const num=v=>{const x=parseFloat(String(v).replace(',','.').replace(/\s/g,''));return Number.isFinite(x)?x:NaN},cl=(v,a,b,d)=>{v=+v;return Number.isFinite(v)?Math.min(b,Math.max(a,v)):d};

let D,S=DEF(),C,H,err={},open=null,wopen=new Set(),by='e',copen=null,buy={};
try{buy=JSON.parse(localStorage.getItem('rem_kup')||'{}')||{}}catch{}

/* ——— стан у посиланні ——— */
const pack=()=>{const o=[1,S.lv,S.h,S.rooms.map(r=>[r.t,r.n===KIND[r.t]?0:r.n,r.a,r.b,r.h===S.h?0:r.h,r.win,r.dv,r.pr,r.fl,r.wl,r.ce,r.kt,r.sv,r.ap]),S.on,S.san,WK.filter(w=>S.who[w]),S.me,S.rz,S.rzo,S.st,S.ex];
  return btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
function unpack(s){const o=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))));if(o[0]!==1||!Array.isArray(o[3]))throw 0;const d=DEF();
  const op=L=>(Array.isArray(L)?L:[]).slice(0,8).map(x=>[cl(x[0],0,20,1),cl(x[1],0,5,2),cl(x[2],0,2,0)|0]);
  d.lv=cl(o[1],0,2,1)|0;d.h=cl(o[2],2,5,2.7);d.rooms=o[3].slice(0,20).filter(r=>KIND[r[0]]).map(r=>R.room(r[0],cl(r[2],.5,20,3),cl(r[3],.5,20,3),{n:String(r[1]||'').slice(0,40),h:r[4]?cl(r[4],2,5,2.7):d.h,win:op(r[5]),dv:op(r[6]),pr:op(r[7]).map(x=>x.slice(0,2)),
    fl:r[8]in R.FLOOR||['no','til'].includes(r[8])?r[8]:'',wl:r[9]in R.WALL||['no','til'].includes(r[9])?r[9]:'',ce:r[10]==='no'?'no':'',kt:cl(r[11],0,12,0),sv:r[12]==null?null:cl(r[12],0,60,0)|0,ap:r[13]}));
  for(const k in o[4])if(k in WORK||k==='vh')d.on[k]=o[4][k]?1:0;for(const k of R.LIST)if(o[5]?.[k]===0)d.san[k]=0;for(const w of o[6]||[])if(WORK[w])d.who[w]=1;
  d.me={sp:cl(o[7]?.sp,1,4,2),ppl:cl(o[7]?.ppl,1,4,1)|0,day:o[7]?.day?1:0};d.rz=o[8]===15?15:10;d.rzo=o[9]?1:0;d.st=/^\d{4}-\d\d-\d\d$/.test(o[10])?o[10]:'';d.ex=o[11]?1:0;return d}
let st;const save=()=>{clearTimeout(st);st=setTimeout(()=>{const p=pack();try{localStorage.setItem('rem',p)}catch{}if(location.hash.startsWith('#r=')||S.ch)history.replaceState(null,'','#r='+p)},250)};
function read(){const m=location.hash.match(/^#r=([\w-]+)/);for(const s of [m&&m[1],(()=>{try{return localStorage.getItem('rem')}catch{return null}})()])if(s)try{S=unpack(s);return}catch{}}

/* ——— план: кімнати в масштабі, складені щільно; розташування умовне ——— */
let P=null,drag=null;const G=.14;
function layout(){const L=S.rooms.map((r,i)=>({i,w:Math.max(r.a,r.b),h:Math.min(r.a,r.b),rot:r.b>r.a})).sort((p,q)=>q.w*q.h-p.w*p.h),A=L.reduce((s,x)=>s+(x.w+G)*(x.h+G),0);let best=null;
  const c=new Set(L.flatMap(x=>[x.w+G,x.h+G]));for(const x of L)for(const y of L)if(x!==y){c.add(x.w+y.w+2*G);c.add(x.w+y.h+2*G)}for(let k=1;k<1.9;k+=.12)c.add(Math.sqrt(A)*k);
  for(const W of c){if(W<Math.max(...L.map(x=>x.h+G))-1e-6||W>Math.sqrt(A)*2.2)continue;const sky=[[0,W,0]],O=[];let bad=false;
    for(const x of L){let b=null;for(const [w,hh,fl] of [[x.w+G,x.h+G,0],[x.h+G,x.w+G,1]])for(let i=0;i<sky.length;i++){const X=sky[i][0];if(X+w>W+1e-6)continue;let y=0,z=0;for(const s of sky)if(s[0]<X+w-1e-6&&s[1]>X+1e-6){y=Math.max(y,s[2])}for(const s of sky)if(s[0]<X+w-1e-6&&s[1]>X+1e-6)z+=(y-s[2])*(Math.min(s[1],X+w)-Math.max(s[0],X));const q=y+hh+z*.6;if(!b||q<b.q-1e-6)b={q,X,y,w,hh,fl}}
      if(!b){bad=true;break}O.push({i:x.i,x:b.X,y:b.y,w:b.w-G,h:b.hh-G,rot:!!b.fl!==x.rot});const N=[];for(const s of sky){if(s[1]<=b.X+1e-6||s[0]>=b.X+b.w-1e-6){N.push(s);continue}if(s[0]<b.X)N.push([s[0],b.X,s[2]]);if(s[1]>b.X+b.w)N.push([b.X+b.w,s[1],s[2]])}N.push([b.X,b.X+b.w,b.y+b.hh]);N.sort((p,q)=>p[0]-q[0]);sky.length=0;for(const s of N){const l=sky[sky.length-1];l&&Math.abs(l[2]-s[2])<1e-6?l[1]=s[1]:sky.push(s)}}
    if(bad)continue;const HH=Math.max(...O.map(o=>o.y+o.h))+G,WW=Math.max(...O.map(o=>o.x+o.w))+G,ar=WW/HH,q=WW*HH*(1+Math.max(0,1.05-ar)*.5+Math.max(0,ar-1.7)*.4);if(!best||q<best.q)best={q,O,W:WW,H:HH}}
  return best}
function plan(){const el=$('#rplan');if(!S.rooms.length){el.innerHTML='<p class="ld">Кімнат ще немає. Додайте першу.</p>';return}
  if(!drag||!P)P=layout();const w=el.clientWidth||400,mx=innerWidth<761?330:Math.min(430,innerHeight*.52),k=Math.min((w-4)/(P.W+G),mx/(P.H+G)),ox=G,oy=G;P.k=k;let s='';
  const order=drag?[...P.O].sort((a,b)=>(a.i===drag.i)-(b.i===drag.i)):P.O;
  for(const o of order){const r=S.rooms[o.i],g=R.geo(r),x=(o.x+ox)*k,y=(o.y+oy)*k,rw=(o.rot?r.b:r.a)*k,rh=(o.rot?r.a:r.b)*k,cx=x+rw/2,cy=y+rh/2,ar=(r.ap?'≈ ':'')+f1(g.F)+' м²',sm=rh<64||rw<96,nm=r.n.length*8.2<rw-14?r.n:'',one=nm&&(r.n.length+ar.length)*8.4+10<rw;
    let t='';if(sm)t=one&&rh>22?`<text x="${cx}" y="${cy+5}">${h(r.n)} <tspan class="b">${ar}</tspan></text>`:rh>52&&rw>58?`<text x="${cx}" y="${cy+5}" class="b">${f1(g.F)}</text>`:`<text x="${cx}" y="${cy+5}" class="b">${o.i+1}</text>`;
    else t=(nm?`<text x="${cx}" y="${cy-12}">${h(nm)}</text>`:'')+`<text x="${cx}" y="${cy+(nm?13:7)}" class="q">${ar}</text>`+(rh>92&&rw>110?`<text x="${cx}" y="${cy+33}" class="d">${f2(o.rot?r.b:r.a)} × ${f2(o.rot?r.a:r.b)}</text>`:'');
    let op='';const line=(L,yy,c)=>{const tot=L.reduce((q,z)=>q+z[0],0)*k,gap=(rw-tot)/(L.length+1);if(gap<2)return;let X=x+gap;for(const z of L){const W=z[0]*k;op+=c==='w'?`<path class="w0" d="M${X} ${yy}h${W}"/><path class="w1" d="M${X} ${yy-1.5}h${W}M${X} ${yy+1.5}h${W}"/>`:`<path class="w0" d="M${X} ${yy}h${W}"/>`;X+=W+gap}};
    if(r.t!=='balcony'){line(r.win,y,'w');line([...r.dv,...r.pr],y+rh,'d')}
    s+=`<g class="rm${open===o.i?' on':''}${err[o.i]?' er':''}" data-r="${o.i}" tabindex="0" role="button" aria-label="${h(r.n)}, ${f1(g.F)} м², відкрити"><rect x="${x}" y="${y}" width="${rw}" height="${rh}"/>${op}${t}<g class="gr" data-g="${o.i}"><rect x="${x+rw-32}" y="${y+rh-32}" width="40" height="40"/><path d="M${x+rw-15} ${y+rh-5}l10 -10M${x+rw-9} ${y+rh-5}l4 -4"/></g></g>`}
  const W=Math.ceil((P.W+G)*k),HH=Math.ceil((P.H+G)*k)+30;s+=`<g class="rsc"><path d="M${2} ${HH-8}h${k}M2 ${HH-13}v10M${2+k} ${HH-13}v10"/><text x="${k+12}" y="${HH-3}">1 м</text></g>`;
  el.innerHTML=`<svg width="${W}" height="${HH}" viewBox="0 0 ${W} ${HH}" role="group" aria-label="Кімнати в масштабі">${s}</svg>`}

/* ——— кімнати ——— */
const inp=(i,k,v,l,c='')=>`<input class="n ${c}" data-i="${i}" data-k="${k}" data-f="${k}${i}" inputmode="decimal" autocomplete="off" value="${f2(v)}" aria-label="${l}">`;
const FO=[['','за рівнем'],['la1','ламінат 31 класу'],['la2','ламінат ялинкою'],['la3','паркетна дошка, дуб'],['til','плитка за рівнем'],['til1','плитка 60 × 60, дешевша'],['til2','плитка 60 × 60'],['til3','плитка 60 × 60, дорожча'],['no','не чіпаю']];
const WO=w=>w?[['','плитка біля ванни, решта мікроцемент'],['til','плитка на всіх стінах'],['no','не чіпаю']]:[['','фарба за рівнем'],['pa1','фарба Triora'],['pa2','фарба Dufa'],['pa3','фарба Eskaro'],['til','плитка на всіх стінах'],['no','не чіпаю']];
const sel=(i,k,L,v,l)=>`<label class="sl"><span>${l}</span><select data-i="${i}" data-k="${k}" data-f="${k}${i}">${L.map(([a,b])=>`<option value="${a}"${a===v?' selected':''}>${b}</option>`).join('')}</select></label>`;
function holes(r,i,k,t,add){const L=r[k];return `<div class="rho"><b>${t}</b>${L.map((x,j)=>`<span class="rhl">${`<input class="n s" data-i="${i}" data-h="${k}" data-j="${j}" data-c="0" data-f="${k}${i}_${j}_0" inputmode="decimal" autocomplete="off" value="${f2(x[0])}" aria-label="Ширина, м">`} × <input class="n s" data-i="${i}" data-h="${k}" data-j="${j}" data-c="1" data-f="${k}${i}_${j}_1" inputmode="decimal" autocomplete="off" value="${f2(x[1])}" aria-label="Висота, м">${
  k==='dv'?`<select data-i="${i}" data-dk="${j}" data-f="dk${i}_${j}" aria-label="Які двері"><option value="1"${x[2]===1?' selected':''}>нові двері</option><option value="0"${x[2]===0?' selected':''}>лише отвір</option><option value="2"${x[2]===2?' selected':''}>вхідні</option></select>`:k==='win'?`<label class="rk1"><input type="checkbox" data-i="${i}" data-wf="${j}"${x[2]?' checked':''}>до підлоги</label>`:''}<button type="button" data-del="${k}" data-i="${i}" data-j="${j}" aria-label="Прибрати">×</button></span>`).join('')}<button type="button" class="rad" data-add="${k}" data-i="${i}">${add}</button></div>`}
function rooms(){const A=document.activeElement,f=A?.closest?.('#rrooms')?A.dataset.f:null;let s=`<div class="rr rhd"><span></span><span>Кімната</span><span>Довж<u>ина</u></span><span>Шир<u>ина</u></span><span>Площа</span><span></span></div>`;
  S.rooms.forEach((r,i)=>{const g=R.geo(r),o=open===i;s+=`<div class="ri${o?' on':''}" data-ri="${i}"><div class="rr"><i>${i+1}</i><input class="nm" data-i="${i}" data-k="n" data-f="n${i}" value="${h(r.n)}" maxlength="40" aria-label="Назва кімнати">${inp(i,'a',r.a,'Довжина, м')}${inp(i,'b',r.b,'Ширина, м')}<b data-ar="${i}">${r.ap?'≈'+E:''}${f1(g.F)}</b><button type="button" class="rmo" data-open="${i}" data-f="o${i}" aria-expanded="${o}" aria-label="Вікна, двері, матеріали: ${h(r.n)}"></button></div><div class="er" data-er="${i}">${ermsg(i)}</div>`;
    if(o)s+=`<div class="rd"><div class="r3"><label class="sl s2"><span>Стеля, м</span>${inp(i,'h',r.h,'Висота стелі, м')}</label>${r.t==='kitchen'||r.t==='living'?`<label class="sl s2"><span>Кухонний ряд, м</span>${inp(i,'kt',r.kt,'Довжина кухні, м')}</label>`:''}${r.t!=='balcony'?`<label class="sl s2"><span>Світильників</span>${inp(i,'sv',R.svit(r),'Кількість світильників')}</label>`:''}</div>
${holes(r,i,'win','Вікна','додати вікно')}${holes(r,i,'dv','Двері','додати двері')}${holes(r,i,'pr','Прохід без дверей','додати прохід')}
<div class="r2">${sel(i,'fl',R.wet(r)?FO.filter(x=>!/^la/.test(x[0])):FO,r.fl,'Підлога')}${sel(i,'wl',WO(R.wet(r)),r.wl,'Стіни')}${sel(i,'ce',[['','за рівнем'],['no','не чіпаю']],r.ce,'Стеля')}</div>
<p class="rq2" data-geo="${i}">${geot(g)}</p><p class="lk"><button type="button" data-all="${i}">Такі матеріали в усіх житлових</button><button type="button" data-rm="${i}">Прибрати кімнату</button></p></div>`;
    s+='</div>'});
  $('#rrooms').innerHTML=s;$('#radd').innerHTML=`<label class="sl"><span>Додати кімнату</span><select id="rnew" data-f="new"><option value="">виберіть</option>${Object.entries(KIND).map(([k,n])=>`<option value="${k}">${n.toLowerCase()}</option>`).join('')}</select></label><label class="sl s2"><span>Стеля всюди, м</span><input class="n" id="rhh" inputmode="decimal" value="${f2(S.h)}"></label>`;
  if(f)$(`#rrooms [data-f="${CSS.escape(f)}"]`)?.focus({preventScroll:true})}
const geot=g=>`Підлога ${f2(g.F)}${E}м², стіни без вікон і дверей ${f2(g.W)}${E}м², плінтуса ${f1(g.pli)}${E}м.`;
const ermsg=i=>err[i]?`<p>${h(err[i][1])}${err[i][2]?` <button type="button" data-fix="${i}">Так, ${f2(err[i][2])}</button>`:''}</p>`:'';

/* ——— сума ——— */
const sums=(who,X=C)=>{let w=0;for(const k of WK)if(!who[k])w+=X.W[k].work;const T=R.tools(H,who,S.me).reduce((q,t)=>q+t.s,0),b=X.mat+w;return {mat:X.mat,work:w,tool:T,rz:S.rzo?Math.round((b+T)*S.rz/100):0,save:X.work-w}};
const tot=z=>z.mat+z.work+z.tool+z.rz,act=()=>WK.filter(w=>C.W[w].mat||C.W[w].work);
const part=()=>Object.fromEntries([...LIGHT,...(R.skl('pid',C)[0]<2?['pid']:[])].map(k=>[k,1])),allme=()=>Object.fromEntries(WK.map(k=>[k,1]));
const same=(a,b)=>act().filter(w=>C.W[w].work).every(w=>!!a[w]===!!b[w]);
const week=who=>R.rozklad(S,D,C,H,who).weeks;
let af,sv0;function roll(v){const e=$('#rsum'),a=sv0??v,t0=performance.now();cancelAnimationFrame(af);if(a===v||matchMedia('(prefers-reduced-motion:reduce)').matches){sv0=v;e.textContent=grn(v);return}const f=t=>{const k=Math.min(1,Math.max(0,(t-t0)/420));sv0=k<1?Math.round(a+(v-a)*(1-(1-k)**3)):v;e.textContent=grn(sv0);if(k<1)af=requestAnimationFrame(f)};af=requestAnimationFrame(f)}
function sum(){const z=sums(S.who),T=tot(z),A=S.rooms.reduce((q,r)=>q+r.a*r.b,0),pr=[['Бригада',{}],['Частину сам',part()],['Усе сам',allme()]],A0=document.activeElement?.closest?.('#rs')?document.activeElement.dataset.f:null;
  const lv=LV.map((n,i)=>{if(i===S.lv)return T;const c=R.count(R.items({...S,lv:i},D),D);return tot(sums(S.who,c))});
  $('#rs').innerHTML=`<p class="rx">${S.ex?'Приклад: квартира зі сторінки «Квартира в 3D». Впишіть свої розміри.':`Ваша квартира, ${np(S.rooms.length,'кімнат')}, ${f1(A)}${E}м²`}</p><p class="rT"><span id="rsum">${grn(sv0??T)}</span> <small>грн</small></p>
<div class="seg3" role="radiogroup" aria-label="Рівень матеріалів">${LV.map((n,i)=>`<button type="button" role="radio" data-lv="${i}" data-f="lv${i}" aria-checked="${i===S.lv}"><b>${n}</b><span>${grn(lv[i]/1000)}${E}тис.</span></button>`).join('')}</div>
<div class="seg3" role="radiogroup" aria-label="Хто робить">${pr.map(([n,w],i)=>{const on=same(S.who,w);return `<button type="button" role="radio" data-who="${i}" data-f="who${i}" aria-checked="${on}"><b>${n}</b><span>${grn(tot(sums(w))/1000)}${E}тис.<br>${np(week(w),'тижнів')}</span></button>`}).join('')}</div>
<dl class="rk"><div><dt>Матеріали${S.on.meb||S.on.teh?' й речі':''}</dt><dd>${grn(z.mat)}</dd></div><div><dt>Робота бригади</dt><dd>${grn(z.work)}</dd></div>${z.tool?`<div><dt>Інструмент для вас</dt><dd>${grn(z.tool)}</dd></div>`:''}<div class="rz"><dt><label class="rk1"><input type="checkbox" data-rzo data-f="rzo"${S.rzo?' checked':''}>Резерв</label><button type="button" data-rz="${S.rz===10?15:10}" data-f="rz" title="Змінити відсоток">${S.rz}${E}%</button></dt><dd>${S.rzo?grn(z.rz):'0'}</dd></div></dl>
${z.save-z.tool>0?`<p class="rsv">Працюючи самі, ви не платите бригаді ${uah(z.save)}${z.tool?`, а за інструмент віддасте ${uah(z.tool)}`:''}.</p>`:''}<p class="lk"><button type="button" data-copy="link">Скопіювати посилання</button><button type="button" data-copy="print">Друк</button><button type="button" data-copy="reset">Спочатку</button></p><p class="vh" aria-live="polite" id="rlive"></p>`;
  roll(T);if(A0)$(`#rs [data-f="${A0}"]`)?.focus({preventScroll:true});clearTimeout(sum.t);sum.t=setTimeout(()=>{const l=$('#rlive');if(l)l.textContent=`Разом ${grn(T)} гривень`},900);
  $('#rcap').innerHTML=`Кімнати в масштабі, як вони стоять у квартирі, не показано. Потягніть кут, щоб змінити розмір.${S.rooms.some(r=>r.ap)?' Знак ≈ означає приблизний розмір, його склала сторінка за площею.':''}`;
  $('#rbar').innerHTML=`<b>${grn(T)}${E}грн</b><span>${LV[S.lv].toLowerCase()}, ${np(week(S.who),'тижнів')}</span><nav aria-label="Розділи"><a href="#rem">Розміри</a><a href="#roboty">Роботи</a><a href="#poriadok">Порядок</a><a href="#pokupky">Покупки</a></nav>`}

/* ——— роботи ——— */
const QU={sht:'W',scr:'F',gkl:'C',hyd:'',til:'',shp:'',niv:'',far:'',mic:'',pid:'',pli:'',dvr:''};
const PRE=[['Голі стіни й плита',{}],['Стяжка й штукатурка вже є',{scr:0,sht:0}],['Лише освіжити',{scr:0,sht:0,gkl:0,hyd:0,til:0,niv:0,mic:0,dvr:0,san:0,kit:0,sve:0}]];
const isPre=p=>WK.filter(w=>w!=='meb'&&w!=='teh').every(w=>(S.on[w]??1)===(p[w]??1));
function qty(w){const j=C.W[w].jobs.filter(j=>!['gru','zat','shp','shc','fac','ins','van','syf'].includes(j.k)||w==='shp'&&j.k!=='gru');if(['san','kit','meb','teh'].includes(w))return '';
  if(w==='shp'||w==='far'){const q=C.W[w].jobs.filter(j=>['shp','shc','far','fac'].includes(j.k)).reduce((s,x)=>s+x.q,0);return q?f1(q)+E+'м²':''}const u={};for(const x of j)u[x.u]=(u[x.u]||0)+x.q;return Object.entries(u).map(([a,b])=>f1(b)+E+a).slice(0,2).join(', ')}
function works(){const el=$('#rw'),A=document.activeElement?.closest?.('#rw')?document.activeElement.dataset.f:null;
  let s=`<div class="rpre"><span>Що вже зроблено:</span><div class="bk-seg" role="group" aria-label="Стан квартири">${PRE.map(([n,p],i)=>`<button type="button" data-pre="${i}" data-f="pre${i}" aria-pressed="${isPre(p)}">${n}</button>`).join('')}</div></div><div class="rw rth"><span></span><span>Робота</span><span>Обсяг</span><span>Матеріали</span><span>Робота бригади</span><span>Хто робить</span></div>`;
  const full=R.count(R.items({...S,on:{...S.on,...Object.fromEntries(WK.map(w=>[w,1]))}},D),D);
  for(const w of WK){const f=full.W[w];if(!f.mat&&!f.work)continue;const on=!!(S.on[w]??1),x=on?C.W[w]:f,me=!!S.who[w],T=WORK[w],o=wopen.has(w),[sk]=R.skl(w,C),cus=w==='kit'&&!x.work&&x.mat;
    s+=`<div class="rwi${on?'':' roff'}${o?' on':''}" id="w_${w}"><div class="rw"><label class="rk1"><input type="checkbox" data-on="${w}" data-f="on${w}"${on?' checked':''} aria-label="Рахувати: ${T.n}"></label><button type="button" class="rwn" data-w="${w}" data-f="w${w}" aria-expanded="${o}"><b>${T.n}</b>${T.a?`<span>${T.a}</span>`:''}</button><span class="q">${on?qty(w):''}</span><span class="m"><u>Матеріали </u>${on?grn(x.mat):'≈'+E+grn(x.mat)}</span><span class="m${me&&on?' rcut':''}"><u>Робота </u>${x.work?grn(x.work):'у ціні'}</span>${x.work||w==='teh'?w==='teh'&&!x.work?'<span></span>':`<div class="bk-seg wh" role="group" aria-label="Хто робить: ${T.n}"><button type="button" data-bw="${w}" data-f="b${w}" aria-pressed="${!me}">Бригада</button><button type="button" data-mw="${w}" data-f="m${w}" aria-pressed="${me}">Я</button></div>`:`<span class="m">${w==='kit'?'майстерня':''}</span>`}</div>`;
    if(o)s+=det(w,on);s+='</div>'}
  el.innerHTML=s+`<p class="sm rwm">Меблі й техніку вимкнено, бо ремонт рахують без них. Увімкніть, і додасться набір схожих речей із каталогу: диван, ліжко, шафи, стіл, холодильник, плита, пральна. Дитячого ліжка в наших цінах немає.${S.rooms.some(r=>r.dv.some(d=>d[2]===2))?` <label class="rk1"><input type="checkbox" data-on="vh" data-f="onvh"${S.on.vh?' checked':''}>Міняти й вхідні двері</label>`:''}</p>`;
  if(A)el.querySelector(`[data-f="${A}"]`)?.focus({preventScroll:true})}
function det(w,on){const T=WORK[w],x=C.W[w],[sk,why]=R.skl(w,C),hh=H[w]?.h||0,me=S.me;if(!on)return `<div class="wd"><p>Цю роботу вимкнено. Увімкніть позначку, щоб побачити подробиці.</p></div>`;
  const dn=(hr,p)=>{const d=Math.max(1,Math.ceil(hr/(8*p)-1e-6));return np(d,'днів')},tl=R.tools(H,{[w]:1},me);
  let s='<div class="wd"><div class="wa">';
  if(x.work){s+=`<h4>Якщо самому</h4><p class="rsk s${sk}"><i></i><i></i><i></i><b>${DN[sk]}.</b> ${nb(why)}</p><dl><dt>Не платите бригаді</dt><dd>${uah(x.work)}</dd>${hh?`<dt>Час</dt><dd>вам близько ${np(Math.round(hh*me.sp),'годин')}, це ${dn(hh*me.sp,me.ppl)}${me.ppl>1?' удвох':''}. Бригаді з двох ${dn(hh,2)}.${H[w].est?' Норми для цієї роботи ми не знайшли, тому час виведено з розцінки.':''}</dd>`:''}</dl>`;
    if(tl.length)s+=`<h4>Інструмент</h4><ul class="rtl">${tl.map(t=>`<li><b>${t.n}</b><span>${t.r?t.rent?`орендувати на ${np(t.d,'діб')}, ${uah(t.r*t.d)}${t.b?`. Купити ${link(t,'від '+grn(t.b)+' грн')}`:''}`:`${link(t,`купити, ${grn(t.b)} грн`)}. Оренда ${grn(t.r)}${E}грн за добу, на ${np(t.d,'діб')} вийде дорожче`:t.b?link(t,`купити, ${grn(t.b)} грн`):'купити, недорого, у суму не входить'}</span></li>`).join('')}</ul>`}
  if(w==='san')s+=`<h4>Що ставимо</h4><div class="bn">${R.LIST.map(k=>`<label class="rk1"><input type="checkbox" data-bn="${k}" data-f="bn${k}"${S.san[k]===0?'':' checked'}>${BN[k]}</label>`).join('')}</div>`;
  s+='</div><div class="wb">';const B=C.buy.filter(b=>b.by.some(y=>y[0]===w));
  if(B.length)s+=`<h4>Матеріали <em>${uah(x.mat)}</em></h4><ul class="rln">${B.map(b=>`<li><span>${link({u:b.url,n:b.name})}</span><small>${need(b)}</small></li>`).join('')}</ul>`;
  if(x.jobs.length)s+=`<h4>Робота <em>${uah(x.work)}</em></h4><ul class="rln">${x.jobs.map(j=>`<li><span>${link({u:j.url,n:j.n})}</span><small>${f1(j.q)}${E}${j.u} ×${E}${grn(j.p)}${E}грн = ${uah(j.s)}. Зазвичай ${j.range}${E}грн</small></li>`).join('')}</ul>`;
  const src=T.src.map(k=>link(SRC[k]));if(src.length)s+=`<p class="sr">Час і правила: ${src.join(', ')}.</p>`;return s+'</div></div>'}
const cnt=b=>b.pk?np(b.n,b.pu||'штук')+(b.pool&&b.pk!==1?` по ${f2(b.pk)}${E}${b.u}`:''):f2(b.n)+E+(D.goods[b.g].per||(b.u==='м²'||b.u==='м'?b.u:'шт'));
const need=b=>`${b.pk&&b.pk!==1&&b.u?`треба ${f1(b.need)}${E}${b.u}, `:''}${nb(cnt(b))} ×${E}${b.p%1&&b.p<1000?f2(b.p):grn(b.p)}${E}грн = ${uah(b.s)}`.replace(/^1\u00a0\S+ ×\u00a0.* = /,m=>m.split(' ×')[0]+', ');
function ban(){const L=[['Газ','Переносити, міняти й під’єднувати плиту чи колонку може лише організація з дозволом. Газ відключає й пускає газорозподільне підприємство.',SRC.gaz,'пункт 5.5'],
  ['Стояки води й каналізації','У спільні мережі будинку втручатися не можна, навіть під час ремонту. Стояк перекриває й міняє виконавець послуг або управитель.',SRC.voda,'пункт 49'],
  ['Лічильник і потужність','Пломби на лічильнику мають лишитися цілі. Якщо нова проводка потребує більшої потужності, це погоджують з оператором мережі. Щиток і нові лінії віддайте електрику, бо помилка може скінчитися пожежею.',SRC.el,'пункт 5.5.5'],
  ['Несучі стіни','Прорізати, розширювати двері чи розбирати несучу стіну не можна, якщо від цього слабшає будинок. Будь-яке перепланування спершу погоджують.',SRC.p76,'пункти 1.4.1 і 1.4.4']];
  $('#rban').innerHTML=L.map(([a,b,c,d])=>`<div><b>${a}</b><p>${b} <small>${link(c)}, ${d}.</small></p></div>`).join('')}

/* ——— порядок ——— */
const day0=()=>{const d=S.st?new Date(S.st+'T12:00'):new Date();if(isNaN(d))return new Date();d.setHours(12,0,0,0);const k=(d.getDay()+6)%7;d.setDate(d.getDate()+(k?7-k:0));return d};
const dt=(n,y)=>{const d=day0();d.setDate(d.getDate()+n);return `${d.getDate()}${E}${MON[d.getMonth()]}${y||d.getFullYear()!==day0().getFullYear()?E+d.getFullYear():''}`},iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
let Z;function order(){Z=R.rozklad(S,D,C,H,S.who);const b=week({}),m=week(allme()),me=act().some(w=>S.who[w]&&C.W[w].work),L=Z.list,wk=Math.max(1,Z.weeks),step=[1,2,4,8,13,26,52].find(x=>wk/x<=(innerWidth<761?6:13))||52,X=v=>v/(wk*7)*100;
  $('#rwk').innerHTML=L.length?`Бригаді з двох людей треба ${np(b,'тижнів')}. ${S.me.day?'Самому, щодня':'Самому, лише у вихідні,'} ${np(m,'тижнів')}. Так, як вибрали ви: <b>${np(Z.weeks,'тижнів')}</b>, до ${dt(Z.end-1,1)}.`:'Увімкніть хоч одну роботу, і тут з’явиться порядок.';
  let s=`<div class="rcc"><label class="sl"><span>Починаємо</span><input type="date" id="rst" value="${iso(day0())}"></label><label class="sl"><span>Коли працюю я</span><select data-me="day"><option value="0">у вихідні</option><option value="1"${S.me.day?' selected':''}>щодня</option></select></label><label class="sl"><span>Скільки нас</span><select data-me="ppl"><option value="1">я сам</option><option value="2"${S.me.ppl===2?' selected':''}>удвох</option></select></label><label class="sl"><span>Мій темп</span><select data-me="sp">${[[1.5,'трохи повільніше за майстра'],[2,'удвічі повільніше'],[3,'утричі повільніше']].map(([v,t])=>`<option value="${v}"${v===S.me.sp?' selected':''}>${t}</option>`).join('')}</select></label></div>
<div class="rch"><div class="ax"><span>Тижні</span><div>${Array.from({length:Math.ceil(wk/step)},(_,i)=>X(i*step*7)>93&&i?'':`<i style="left:${X(i*step*7)}%">${i*step+1}</i>`).join('')}</div></div>
<button type="button" class="rcr rprv" data-c="0" data-f="c0" aria-expanded="${copen==='0'}"><span class="rcn">Проводка, труби, перегородки</span><span class="rtr"><em>до початку, у рахунку їх немає</em></span></button>${copen==='0'?'<p class="rcd">Електрик і сантехнік заходять першими, бо кабелі й труби ховаються під штукатурку та стяжку. Коли вони закінчать, починайте цей план.</p>':''}`;
  for(const z of L){const seg=[];for(const d of z.days){const l=seg[seg.length-1];l&&l[1]===d?l[1]=d+1:seg.push([d,d+1])}const dry=L.some(q=>q.d.includes(z.w)&&q.s>=z.e)&&z.p;
    s+=`<button type="button" class="rcr${z.c?' rme':''}" data-c="${z.w}" data-f="c${z.w}" aria-expanded="${copen===z.w}"><span class="rcn">${WORK[z.w].n}<small>${dt(z.s)}${z.e-z.s>1?' – '+dt(z.e-1):''}</small></span><span class="rtr">${seg.map(([a,b])=>`<i class="rwb" style="left:${X(a)}%;width:${X(b-a)}%"></i>`).join('')}${dry?`<i class="rdr" style="left:${X(z.e)}%;width:${X(z.p)}%"></i>`:''}</span></button>`;
    if(copen===z.w)s+=`<div class="rcd"><p>${z.c?'Робите ви':'Робить бригада'}: ${z.h?`близько ${np(Math.round(z.h)||1,'годин')} роботи, `:''}${np(z.n,'днів')}.${z.d.length?' '+after(z,L):''}</p>${z.why?`<p>${z.p&&dry?`Потім чекаємо ${np(z.p,'діб')}. `:''}${nb(z.why)} ${z.src.length?`<small>${z.src.map(x=>link(x)).join(', ')}.</small>`:''}</p>`:''}<p class="lk"><button type="button" data-gow="${z.w}">Складність та інструмент</button><button type="button" data-gob="${z.w}">Що для цього купити</button></p></div>`}
  s+=`</div><ul class="bk-key"><li><i style="--c:var(--i)"></i>працює бригада</li><li><i class="k2"></i>працюєте ви</li><li><i class="h1"></i>сохне</li></ul><p class="sm">Час рахуємо за українськими нормами праці: ${link(SRC.n11,'підлоги')}, ${link(SRC.n15,'оздоблення')}, ${link(SRC.n10,'двері')}. Бригада працює з понеділка до п’ятниці по 8 годин, ви теж по 8. Темп новачка вибираєте самі, це не норма. Свята й очікування майстрів не враховано. Висихання подано за плюс 20 градусів, у холодній квартирі чекати довше.</p>`;
  const A=document.activeElement?.closest?.('#rc')?document.activeElement.dataset.f:null;$('#rc').innerHTML=s;if(A)$(`#rc [data-f="${A}"]`)?.focus({preventScroll:true})}
const after=(z,L)=>{const a=z.d.map(x=>x.slice(0,3)).filter(k=>L.some(q=>q.w===k));return a.length?`Починати можна, коли готове: ${a.map(k=>WORK[k].n.toLowerCase()).join(', ')}.`:''};

/* ——— покупки ——— */
const bk=b=>b.g+'|'+b.n;
const forr=b=>[...new Set(b.by.map(x=>S.rooms[x[1]]?.n).filter(Boolean))];
function shop(){const L=C.buy,ord=Object.fromEntries(Z.list.map((z,i)=>[z.w,i])),got=L.filter(b=>buy[bk(b)]).reduce((q,b)=>q+b.s,0),shops={};for(const b of L)(shops[b.shop]??=[]).push(b);
  $('#rbh').innerHTML=L.length?`${np(L.length,'позицій')} у ${Object.keys(shops).length===1?'одному магазині':`${Object.keys(shops).length} магазинах`} на ${uah(C.mat)}. Кількість уже округлено до цілих пачок. Ціни на ${dd()}, товари схожі, а не єдино правильні.`:'Купувати поки нічого.';
  if(!L.length){$('#rb').innerHTML='';return}
  const row=b=>{const on=!!buy[bk(b)];return `<li class="${on?'rok':''}"><label class="rk1"><input type="checkbox" data-buy="${h(bk(b))}" data-f="y${h(b.key)}"${on?' checked':''} aria-label="Купив: ${h(b.name)}"></label><div><a href="${h(b.url)}" target="_blank" rel="noopener">${nb(b.name)}</a><small>${b.approx?'≈ ціну уточнить замір. ':''}${by==='s'?WORK[b.w].n+'. ':''}${h(forr(b).slice(0,3).join(', '))}${forr(b).length>3?' та інші':''}${by==='e'?'. '+h(b.shop):''}</small></div><span class="c">${nb(cnt(b))}</span><b>${grn(b.s)}</b></li>`};
  const grp=(t,a,id)=>`<section class="rbg" id="${id}"><h3><span>${t}</span><b>${uah(a.reduce((q,b)=>q+b.s,0))}</b></h3><ul>${a.sort((x,y)=>by==='s'&&ord[x.w]-ord[y.w]||y.s-x.s).map(row).join('')}</ul></section>`;
  let s=`<div class="rbt"><div class="bk-seg" role="group" aria-label="Як згрупувати"><button type="button" data-by="e" aria-pressed="${by==='e'}">За етапом</button><button type="button" data-by="s" aria-pressed="${by==='s'}">За магазином</button></div><p id="rgot">${got?`Куплено на ${uah(got)}, лишилось ${uah(C.mat-got)}`:'Позначайте, що вже купили'}</p><p class="lk"><button type="button" data-copy="list">Скопіювати список</button><button type="button" data-copy="print">Друк на А4</button></p></div>`;
  if(by==='s')for(const k of Object.keys(shops).sort((a,b)=>shops[b].reduce((q,x)=>q+x.s,0)-shops[a].reduce((q,x)=>q+x.s,0)))s+=grp(h(k),shops[k],'b_s');
  else for(const z of Z.list){const a=L.filter(b=>b.w===z.w);if(a.length)s+=grp(`${WORK[z.w].n}<small>купити до ${dt(z.s)}</small>`,a,'b_'+z.w)}
  const one=R.count(R.items(S,D),D,{okremo:true}).mat-C.mat;$('#rb').innerHTML=s+(one>300?`<p class="sm">Усе однакове порахуйте разом і купуйте раз. Якби брати окремо на кожну кімнату, зайві пачки коштували б ще ${uah(one)}.</p>`:'')}
const dd=()=>D.date.split('-').reverse().join('.');
const ttl=()=>`Ремонт, ${f1(S.rooms.reduce((q,r)=>q+r.a*r.b,0))} м², рівень «${LV[S.lv].toLowerCase()}», ціни на ${dd()}`;
function txt(){const s=[ttl(),''];for(const z of Z.list){const a=C.buy.filter(b=>b.w===z.w);if(!a.length)continue;s.push(`${WORK[z.w].n}, купити до ${dt(z.s)}:`);for(const b of a)s.push(`- ${b.name}, ${cnt(b)}, ${grn(b.s)} грн. ${b.shop}, ${b.url}`);s.push('')}s.push(`Разом матеріали: ${grn(C.mat)} грн`);return s.join('\n').replace(/\u00a0/g,' ')}
function print_(){$('.rmp')?.remove();const z=sums(S.who),e=document.createElement('div');e.className='rmp';
  e.innerHTML=`<h1>${ttl()}</h1><p>${S.rooms.map(r=>`${h(r.n)} ${f2(r.a)} × ${f2(r.b)} м`).join('; ')}.</p><table><thead><tr><th>Робота</th><th>Коли</th><th>Хто</th><th>Матеріали</th><th>Робота</th></tr></thead><tbody>${Z.list.map(x=>`<tr><td>${WORK[x.w].n}</td><td>${dt(x.s)}${x.e-x.s>1?' – '+dt(x.e-1):''}</td><td>${C.W[x.w].work?x.c?'сам':'бригада':''}</td><td>${grn(C.W[x.w].mat)}</td><td>${x.c?'':grn(C.W[x.w].work)}</td></tr>`).join('')}<tr class="t"><td colspan="3">Разом</td><td>${grn(z.mat)}</td><td>${grn(z.work)}</td></tr></tbody></table><p>${z.tool?`Інструмент ${uah(z.tool)}. `:''}${S.rzo?`Резерв ${S.rz} % ${uah(z.rz)}. `:''}<b>Усього ${uah(tot(z))}.</b> Без проводки, труб, опалення, вікон, доставки й вивозу сміття.</p>
<h2>Що купити</h2><table class="b"><thead><tr><th></th><th>Товар</th><th>Магазин</th><th>Кількість</th><th>Грн</th></tr></thead>${Z.list.map(x=>{const a=C.buy.filter(b=>b.w===x.w);return a.length?`<tbody><tr class="t"><td colspan="4">${WORK[x.w].n}, до ${dt(x.s)}</td><td>${grn(a.reduce((q,b)=>q+b.s,0))}</td></tr>${a.map(b=>`<tr><td>${buy[bk(b)]?'☑':'☐'}</td><td>${nb(b.name)}</td><td>${h(b.shop)}</td><td>${nb(cnt(b))}</td><td>${grn(b.s)}</td></tr>`).join('')}</tbody>`:''}).join('')}</table><p>Орієнтовно. Товари схожі, ціни магазинів на ${dd()}.</p>`;
  document.body.append(e);document.documentElement.classList.add('rmpr');addEventListener('afterprint',()=>setTimeout(()=>{e.remove();document.documentElement.classList.remove('rmpr')},1200),{once:true});window.print()}
function src(){const m=C.buy.filter(b=>b.pool||/^gk/.test(b.g)).reduce((q,b)=>q+(b.u==='кг'?b.n*b.pk:/^gk/.test(b.g)?b.n*(b.g==='gk2'?23.1:22.2):0),0);$('#rvaga').textContent=m>500?`Лише суміші й гіпсокартон важать близько ${f1(m/1000)}${E}т. Перевірте, чи працює ліфт.`:'Поверх без ліфта коштує окремо.';
  $('#rsrc').innerHTML=`<p>Ціни товарів узято зі сторінок магазинів ${dd()}, вони міняються щодня. Розцінки майстрів: середні за довідником <a href="https://www.rabotniki.ua/uk" target="_blank" rel="noopener">Rabotniki.ua</a>, у вашому місті може бути інакше. Складність оцінили ми самі. Оренда: ${link(SRC.or)}, купівля інструменту: Епіцентр, 23.12.2026.</p><p>Час роботи: ${['n11','n15','n10'].map(k=>link(SRC[k])).join('; ')}.</p><p>Висихання: ${['cn68','cr65','cl51','cm11','ce40','ct29','kast'].map(k=>link(SRC[k])).join('; ')} і сторінки самих сумішей.</p><p>Заборони: ${['gaz','voda','el','p76'].map(k=>link(SRC[k])).join('; ')}.</p>`}

/* ——— усе разом ——— */
function calc(){C=R.count(R.items(S,D),D);H=R.hours(C,D).H}
function draw(o={}){calc();if(!o.typing)rooms();else light();plan();sum();works();order();shop();src();save()}
function light(){S.rooms.forEach((r,i)=>{const g=R.geo(r),a=$(`[data-ar="${i}"]`),q=$(`[data-geo="${i}"]`);if(a)a.innerHTML=(r.ap?'≈'+E:'')+f1(g.F);if(q)q.innerHTML=geot(g);const e=$(`[data-er="${i}"]`);if(e)e.innerHTML=ermsg(i)})}
function ch(o){S.ch=1;draw(o)}
/* число з поля: якщо нереальне, лишаємо попереднє в рахунку й кажемо, що не так */
function put(i,fn,el){const r=S.rooms[i],t=structuredClone(r);fn(t);const e=R.check(t);if(e.length){err[i]=e[0];err[i].fix=el;light();el?.setAttribute('aria-invalid','true');return false}delete err[i];S.rooms[i]=t;t.ap=0;S.ex=0;el?.removeAttribute('aria-invalid');ch({typing:1});return true}
const go=e=>e&&e.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth',block:'start'});
async function clip(t,b,was){let ok=true;try{await navigator.clipboard.writeText(t)}catch{const a=document.createElement('textarea');a.value=t;a.style.cssText='position:fixed;opacity:0';document.body.append(a);a.select();ok=document.execCommand('copy');a.remove()}b.textContent=ok?'Скопійовано':'Не вдалося скопіювати';setTimeout(()=>{b.textContent=was},1700)}

function bind(){const M=$('#main');
  M.addEventListener('click',e=>{const t=e.target.closest('button,[data-r]');if(!t)return;const d=t.dataset;
    if(d.lv){S.lv=+d.lv;ch()}else if(d.who){S.who=[{},part(),allme()][+d.who];ch()}else if(d.rz){S.rz=+d.rz;S.rzo=1;ch()}
    else if(d.r!=null){if(moved)return;open=open===+d.r?null:+d.r;rooms();plan();const q=$(`[data-ri="${d.r}"]`);if(open!=null&&innerWidth<1001)go(q);else if(open!=null)q.querySelector('.n')?.focus({preventScroll:true})}
    else if(d.open!=null){open=open===+d.open?null:+d.open;rooms();plan()}
    else if(d.fix!=null){const i=+d.fix,[k,,v]=err[i];S.rooms[i]={...S.rooms[i],[k]:v,ap:0};delete err[i];S.ex=0;ch()}
    else if(d.add){const r=S.rooms[+d.i];r[d.add].push(d.add==='win'?[1.5,1.5,0]:d.add==='dv'?[.8,2.05,1]:[1,2.1]);S.ex=0;chk(+d.i);ch()}
    else if(d.del){S.rooms[+d.i][d.del].splice(+d.j,1);delete err[+d.i];S.ex=0;ch()}
    else if(d.rm!=null){S.rooms.splice(+d.rm,1);open=null;err={};S.ex=0;ch()}
    else if(d.all!=null){const r=S.rooms[+d.all];for(const x of S.rooms)if(!R.wet(x)&&!R.wet(r)&&x.t!=='balcony'){x.fl=r.fl;x.wl=r.wl;x.ce=r.ce}ch();}
    else if(d.k){S.k=+d.k;document.querySelectorAll('#qk button').forEach(b=>b.setAttribute('aria-pressed',b===t))}
    else if(d.w){wopen.has(d.w)?wopen.delete(d.w):wopen.add(d.w);works()}
    else if(d.bw||d.mw){const w=d.bw||d.mw;if(d.mw)S.who[w]=1;else delete S.who[w];ch()}
    else if(d.pre){const p=PRE[+d.pre][1];S.on={vh:S.on.vh,meb:S.on.meb,teh:S.on.teh,...p};ch()}
    else if(d.c){copen=copen===d.c?null:d.c;order()}
    else if(d.gow){wopen.add(d.gow);works();go($('#w_'+d.gow))}
    else if(d.gob){by='e';shop();go($('#b_'+d.gob)||$('#pokupky'))}
    else if(d.by){by=d.by;shop();$(`[data-by="${by}"]`)?.focus()}
    else if(d.copy==='link'){const u=location.origin+location.pathname+'#r='+pack();clip(u,t,'Скопіювати посилання')}
    else if(d.copy==='list')clip(txt(),t,'Скопіювати список');else if(d.copy==='print')print_();
    else if(d.copy==='reset'){S=DEF();err={};open=null;wopen.clear();sv0=undefined;try{localStorage.removeItem('rem')}catch{}history.replaceState(null,'',location.pathname);draw()}});
  M.addEventListener('input',e=>{const t=e.target,d=t.dataset,i=+d.i;
    if(t.classList.contains('n')&&d.i!=null){const v=num(t.value);if(d.h)put(i,r=>{r[d.h][+d.j][+d.c]=v>0?v:NaN},t);else if(d.k==='sv'){if(v>=0&&v<=60){S.rooms[i].sv=Math.round(v);S.ex=0;ch({typing:1})}}else if(d.k==='kt'){if(v>=0&&v<=12){S.rooms[i].kt=v;S.ex=0;ch({typing:1})}else{err[i]=['kt','Кухонний ряд буває до 12 м.'];light()}}else put(i,r=>{r[d.k]=v},t)}
    else if(d.k==='n'){S.rooms[i].n=t.value||KIND[S.rooms[i].t];ch({typing:1})}
    else if(t.id==='rhh'){const v=num(t.value);if(v>=2&&v<=5){S.h=v;S.rooms.forEach((r,j)=>{r.h=v;chk(j)});S.ex=0;ch({typing:1})}}});
  M.addEventListener('change',e=>{const t=e.target,d=t.dataset;
    if(t.id==='rnew'&&t.value){const k=t.value,s=R.shvydko(60,3).find(r=>r.t===k)||R.room(k,3,3);s.ap=1;s.h=S.h;S.rooms.push(s);open=S.rooms.length-1;S.ex=0;ch()}
    else if(d.on){S.on[d.on]=t.checked?1:0;ch()}else if(d.rzo!=null){S.rzo=t.checked?1:0;ch()}
    else if(d.bn){if(t.checked)delete S.san[d.bn];else S.san[d.bn]=0;ch()}
    else if(['fl','wl','ce'].includes(d.k)){S.rooms[+d.i][d.k]=t.value;ch()}
    else if(d.dk!=null){S.rooms[+d.i].dv[+d.dk][2]=+t.value;ch()}else if(d.wf!=null){S.rooms[+d.i].win[+d.wf][2]=t.checked?1:0;ch()}
    else if(d.me){S.me[d.me]=+t.value;ch()}else if(t.id==='rst'){S.st=t.value;ch()}
    else if(d.buy){if(t.checked)buy[d.buy]=1;else delete buy[d.buy];try{localStorage.setItem('rem_kup',JSON.stringify(buy))}catch{}shop();$(`[data-buy="${CSS.escape(d.buy)}"]`)?.focus({preventScroll:true})}});
  M.addEventListener('focusout',e=>{const t=e.target,d=t.dataset;if(!t.classList?.contains('n')||d.i==null||d.h||d.k==='sv')return;const r=S.rooms[+d.i];if(r&&!err[+d.i])t.value=f2(r[d.k])});
  M.addEventListener('keydown',e=>{const t=e.target;if(t.classList?.contains('n')&&(e.key==='ArrowUp'||e.key==='ArrowDown')){e.preventDefault();const st=t.dataset.k==='sv'?1:.05;t.value=f2(Math.max(0,(num(t.value)||0)+(e.key==='ArrowUp'?st:-st)));t.dispatchEvent(new Event('input',{bubbles:true}))}
    else if(t.dataset?.r!=null&&(e.key==='Enter'||e.key===' ')){e.preventDefault();t.dispatchEvent(new MouseEvent('click',{bubbles:true}))}
    else if(t.getAttribute?.('role')==='radio'&&/^Arrow/.test(e.key)){e.preventDefault();const L=[...t.parentElement.children],n=L[(L.indexOf(t)+(/Right|Down/.test(e.key)?1:-1)+L.length)%L.length],f=n.dataset.f;n.click();$(`[data-f="${f}"]`)?.focus()}});
  $('#rq').addEventListener('submit',e=>{e.preventDefault();const v=num($('#qa').value),q=$('#qa');if(!(v>=15&&v<=400)){q.setAttribute('aria-invalid','true');q.focus();$('#rcap').textContent=v>400?'Для площі понад 400 м² краще вписати кімнати по одній.':'Впишіть площу квартири від 15 до 400 м².';return}q.removeAttribute('aria-invalid');q.value=f1(v);S.rooms=R.shvydko(v,S.k||2,S.h);S.ex=0;err={};open=null;ch()});
  // розмір кімнати тягнуть за кут на плані; решта кімнат стоїть, поки не відпустиш
  const pe=$('#rplan');pe.addEventListener('pointerdown',e=>{const g=e.target.closest('.gr');moved=false;if(!g)return;e.preventDefault();const i=+g.dataset.g,o=P.O.find(x=>x.i===i),r=S.rooms[i];drag={i,x:e.clientX,y:e.clientY,w:o.rot?r.b:r.a,h:o.rot?r.a:r.b,rot:o.rot};pe.setPointerCapture(e.pointerId)});
  pe.addEventListener('pointermove',e=>{if(!drag)return;const q=v=>Math.round(Math.min(20,Math.max(.8,v))*20)/20,dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!moved&&Math.hypot(dx,dy)<4)return;moved=true;const w=q(drag.w+dx/P.k),hh=q(drag.h+dy/P.k),t=structuredClone(S.rooms[drag.i]);t.a=drag.rot?hh:w;t.b=drag.rot?w:hh;t.ap=0;if(R.check(t).length)return;delete err[drag.i];S.rooms[drag.i]=t;S.ex=0;S.ch=1;for(const k of ['a','b']){const n=$(`[data-f="${k}${drag.i}"]`);if(n)n.value=f2(t[k])}if(!pend){pend=1;requestAnimationFrame(()=>{pend=0;calc();light();plan();sum()})}});
  const end=()=>{if(!drag)return;drag=null;if(moved)draw();setTimeout(()=>{moved=false},50)};pe.addEventListener('pointerup',end);pe.addEventListener('pointercancel',end);
  pe.addEventListener('pointerover',e=>{const g=e.target.closest('[data-r]');document.querySelectorAll('.ri').forEach(x=>x.classList.toggle('hv',!!g&&x.dataset.ri===g.dataset.r))});pe.addEventListener('pointerleave',()=>document.querySelectorAll('.ri.hv').forEach(x=>x.classList.remove('hv')));
  $('#rrooms').addEventListener('pointerover',e=>{const g=e.target.closest('.ri');pe.querySelectorAll('.rm').forEach(x=>x.classList.toggle('hv',!!g&&x.dataset.r===g.dataset.ri))});$('#rrooms').addEventListener('pointerleave',()=>pe.querySelectorAll('.rm.hv').forEach(x=>x.classList.remove('hv')));
  let w=innerWidth;addEventListener('resize',()=>{if(innerWidth!==w){w=innerWidth;plan();order()}});addEventListener('hashchange',()=>{if(location.hash.startsWith('#r=')){read();err={};open=null;draw()}});
  new IntersectionObserver(x=>{$('#rbar').hidden=x[0].isIntersecting||x[0].boundingClientRect.top>0}).observe($('#rs'))}
const chk=i=>{const e=R.check(S.rooms[i]);if(e.length)err[i]=e[0];else delete err[i]};
let moved=false,pend=0;

async function start(){try{D=await fetch(new URL('../i/kosht.json',import.meta.url)).then(r=>{if(!r.ok)throw Error(r.status);return r.json()})}catch{$('#rs').innerHTML='<p>Ціни не завантажились. <button type="button" class="bk-btn" id="rag">Спробувати ще раз</button></p>';$('#rag').onclick=start;return}
  read();if(!start.b){start.b=1;bind();ban()}const a=$('#qa');a.value=f1(S.rooms.reduce((q,r)=>q+r.a*r.b,0));draw();S.ch=0;clearTimeout(st);document.fonts?.ready.then(()=>plan());window.REM={S:()=>S,C:()=>C,R}}
start();
