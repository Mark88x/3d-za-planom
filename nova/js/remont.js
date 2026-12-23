/* remont.js, «Мій ремонт»: три екрани, на кожному одне рішення. Рахує remont-rah.js, тут лише екрани й натиски.
   Вибір лежить в S, екран у V. Обидва записані в адресі (#e=3&r=…), тому працюють «Назад» у браузері й посилання для іншої людини. */
import * as R from './remont-rah.js';
import {iso} from './remont-plan.js';
const {WORK,WK,SRC,KIND,LV}=R,$=s=>document.querySelector(s),E='\u00a0';
const f1=v=>R.fmt(v,1),f2=v=>R.fmt(v),grn=v=>R.fmt(Math.round(v),0),uah=v=>grn(v)+E+'грн',sho=v=>v>=999500?R.fmt(v/1e6)+E+'млн':grn(v/1000)+E+'тис.';
const h=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const PF={пачок:['пачка','пачки'],рулонів:['рулон','рулони'],відер:['відро','відра'],листів:['лист','листи'],штук:['штука','штуки'],мішків:['мішок','мішки'],каністр:['каністра','каністри'],метрів:['метр','метри'],комплектів:['комплект','комплекти'],
  тижнів:['тиждень','тижні'],днів:['день','дні'],діб:['доба','доби'],годин:['година','години'],речей:['річ','речі']};
const pl=(n,w)=>{const k=w.split(' ')[0],f=PF[k];if(!f)return w;const a=n%10,b=n%100;return (n%1?f[1]:a===1&&b!==11?f[0]:a>1&&a<5&&(b<12||b>14)?f[1]:k)+w.slice(k.length)},np=(n,w)=>f1(n)+E+pl(n,w);
const cl=(v,a,b,d)=>{v=+v;return Number.isFinite(v)?Math.min(b,Math.max(a,v)):d},r5=v=>Math.round(v*20)/20;
const MON=['січня','лютого','березня','квітня','травня','червня','липня','серпня','вересня','жовтня','листопада','грудня'];

/* ——— що робимо ——— */
const PRE=[['Освіжити','Фарба, підлога, плінтуси',{scr:0,sht:0,gkl:0,hyd:0,til:0,niv:0,mic:0,dvr:0,san:0,kit:0,sve:0}],['Ремонт після забудовника','Стяжка й штукатурка вже є',{scr:0,sht:0}],['Усе заново','Від голих стін, з нуля',{}]];
const WHO=['Роблять майстри','Частину сам','Усе сам'],TN=['Легко','Треба навчитись','Краще не братись'];
/* назви матеріалів звичайними словами: товар за посиланням показуємо лише після звірки (поле ok у kosht.json) */
const NM={la1:'Ламінат',la2:'Ламінат ялинкою',la3:'Паркетна дошка',dv:'Дверне полотно',dk:'Дверна коробка',rh:'Дверна ручка',tk:'Змішувач для кухні',bt:'Змішувач для ванни',ts:'Змішувач для умивальника',tv:'Тумба під телевізор',ni:'Приліжкова тумба',jho:'Приліжкова тумба',vn:'Тумба під умивальник',vz:'Тумба під умивальник',
  gk1:'Гіпсокартон',gk2:'Гіпсокартон вологостійкий',cd:'Профіль для стелі, довгий',ud:'Профіль для стелі, по краю',mo0:'Плитка на стіни',mo1:'Мозаїка на стіни',mo2:'Мозаїка на стіни',til:'Плитка 60 × 60 см',bs:'Шторка на ванну',ip:'Світильник, що не боїться води',sp:'Світильник у стелю',in:'Унітаз з інсталяцією',zv:'Шумоізоляція під стяжку',un:'Підкладка під ламінат',st:'Стільниця',le25:'Суміш для рівної підлоги'};
const nam=b=>b.n0==='Плита фартуха'?'Фартух кухні':NM[b.g]||NM[b.g.replace(/\d.*$/,'')]||b.n0;
const lnk=b=>D.goods[b.g].ok?`<a href="${h(b.url)}" target="_blank" rel="noopener">${h(b.name)}</a>`:h(nam(b));

/* ——— квартира за площею: два ряди кімнат, тому план завжди схожий на план ——— */
const TOP={1:[['bed',.44,'Кімната'],['kitchen',.24]],2:[['living',.31],['bed',.24]],3:[['living',.26],['bed',.19],['kid',.15]],4:[['living',.23],['bed',.17],['kid',.14]]},
  BOT={1:[['hall',.19],['bath',.13]],2:[['kitchen',.18],['hall',.14],['bath',.08]],3:[['kitchen',.15],['hall',.14],['bath',.07]],4:[['kitchen',.13],['hall',.14],['kid',.11,'Дитяча 2'],['bath',.06]]},BAL={1:0,2:.05,3:.04,4:.04},MINA={1:20,2:32,3:48,4:62};
function build(A,k,hh=2.7){const W=Math.sqrt(A)*[0,.98,1.12,1.22,1.3][k],base=R.shvydko(A,k,hh),out=[];
  for(const L of [TOP[k],BOT[k]]){const s=L.reduce((q,x)=>q+x[1],0),d=r5(A*s/W);for(const [t,p,n] of L)out.push([t,n,A*p/d,d])}
  if(BAL[k]){const w=Math.min(out[0][2],A*BAL[k]/1.1);out.push(['balcony','',w,A*BAL[k]/w])}
  return out.map(([t,n,a,b])=>{const z=base.find(r=>r.t===t)||base[0];a=Math.max(.8,Math.round(a*100)/100);b=Math.max(.8,Math.round(b*100)/100);return {...structuredClone(z),n:n||KIND[t],a,b,kt:t==='kitchen'?Math.min(3,Math.max(a,b)):0,ap:1}})}
const DEF=()=>({lv:1,h:2.7,rooms:build(50,2),on:{vh:0,meb:0,teh:0,...PRE[1][2]},san:{},who:{},me:{sp:2,ppl:1,day:0},rz:10,rzo:1,st:'',ex:0});
let D,S=DEF(),V='1',C,H,sel=null,exp=null,buy={},touched=false;
try{buy=JSON.parse(localStorage.getItem('rem_kup')||'{}')||{}}catch{}
const area=()=>S.rooms.reduce((q,r)=>q+r.a*r.b,0),kim=()=>Math.min(4,Math.max(1,S.rooms.filter(r=>['living','bed','kid'].includes(r.t)).length)),own=()=>S.rooms.some(r=>!r.ap);

/* ——— стан ——— той самий запис, що й раніше: старі посилання відкриваються */
const pack=()=>btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify([1,S.lv,S.h,S.rooms.map(r=>[r.t,r.n===KIND[r.t]?0:r.n,r.a,r.b,r.h===S.h?0:r.h,r.win,r.dv,r.pr,r.fl,r.wl,r.ce,r.kt,r.sv,r.ap]),S.on,S.san,WK.filter(w=>S.who[w]),S.me,S.rz,S.rzo,S.st,S.ex])))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
function unpack(s){const o=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))));if(o[0]!==1||!Array.isArray(o[3]))throw 0;const d=DEF();
  const op=L=>(Array.isArray(L)?L:[]).slice(0,8).map(x=>[cl(x[0],0,20,1),cl(x[1],0,5,2),cl(x[2],0,2,0)|0]);
  d.lv=cl(o[1],0,2,1)|0;d.h=cl(o[2],2,5,2.7);d.rooms=o[3].slice(0,20).filter(r=>KIND[r[0]]).map(r=>R.room(r[0],cl(r[2],.5,20,3),cl(r[3],.5,20,3),{n:String(r[1]||'').slice(0,40),h:r[4]?cl(r[4],2,5,2.7):d.h,win:op(r[5]),dv:op(r[6]),pr:op(r[7]).map(x=>x.slice(0,2)),
    fl:r[8]in R.FLOOR||['no','til'].includes(r[8])?r[8]:'',wl:r[9]in R.WALL||['no','til'].includes(r[9])?r[9]:'',ce:r[10]==='no'?'no':'',kt:cl(r[11],0,12,0),sv:r[12]==null?null:cl(r[12],0,60,0)|0,ap:r[13]}));if(!d.rooms.length)throw 0;
  d.on={vh:0,meb:0,teh:0};for(const k in o[4])if(k in WORK||k==='vh')d.on[k]=o[4][k]?1:0;for(const k of R.LIST)if(o[5]?.[k]===0)d.san[k]=0;for(const w of o[6]||[])if(WORK[w])d.who[w]=1;
  d.me={sp:cl(o[7]?.sp,1,4,2),ppl:cl(o[7]?.ppl,1,4,1)|0,day:o[7]?.day?1:0};d.rz=o[8]===15?15:10;d.rzo=o[9]?1:0;d.st=/^\d{4}-\d\d-\d\d$/.test(o[10])?o[10]:'';return d}
const VW=['1','1r','2','2n','3','kup','por','pod','vaz'],url=v=>`#e=${v}&r=${pack()}`;
let st;const save=()=>{touched=true;clearTimeout(st);st=setTimeout(()=>{try{localStorage.setItem('rem',pack())}catch{}history.replaceState(null,'',url(V))},200)};
function read(first){const q=new URLSearchParams(location.hash.slice(1)),v=q.get('e'),r=q.get('r');let s=r;if(!s&&first)try{s=localStorage.getItem('rem')}catch{}if(s)try{S=unpack(s)}catch{}V=VW.includes(v)?v:r&&first&&!v?'3':'1'}

/* ——— рахунок ——— */
const cnt=(o={})=>R.count(R.items({...S,...o},D),D),easy=X=>Object.fromEntries(['far','pli','meb',...(R.skl('pid',X)[0]<2?['pid']:[])].map(k=>[k,1])),all=()=>Object.fromEntries(WK.map(k=>[k,1]));
const sums=(X,who=S.who)=>{let w=0;for(const k of WK)if(!who[k])w+=X.W[k].work;const t=R.tools(X===C?H:R.hours(X,D).H,who,S.me).reduce((q,x)=>q+x.s,0),z={mat:X.mat,work:w,tool:t,rz:S.rzo?Math.round((X.mat+w+t)*S.rz/100):0};z.all=z.mat+z.work+z.tool+z.rz;return z};
const preI=()=>PRE.findIndex(p=>WK.filter(w=>w!=='meb'&&w!=='teh').every(w=>(S.on[w]??1)===(p[2][w]??1))),act=()=>WK.filter(w=>C.W[w].work);
const whoI=()=>[{},easy(C),all()].findIndex(o=>act().every(w=>!!o[w]===!!S.who[w]));
const plan=()=>R.rozklad(S,D,C,H,S.who),calc=()=>{C=cnt();H=R.hours(C,D).H};
const day0=()=>{const d=S.st?new Date(S.st+'T12:00'):new Date();d.setHours(12,0,0,0);const k=(d.getDay()+6)%7;d.setDate(d.getDate()+(k?7-k:0));return d},iso8=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const dt=n=>{const d=day0(),y=d.getFullYear();d.setDate(d.getDate()+n);return `${d.getDate()}${E}${MON[d.getMonth()]}${d.getFullYear()!==y?E+d.getFullYear():''}`};
const qty=b=>b.pk?np(b.n,b.pu||'штук')+(b.pool&&b.pk!==1?` по ${f2(b.pk)}${E}${b.u}`:''):f2(b.n)+E+(D.goods[b.g].per||(b.u==='м²'||b.u==='м'?b.u:'шт'));

/* ——— спільні шматки ——— */
const steps=n=>`<ol class="steps" aria-label="Крок ${n} з 3">${['Квартира','Роботи','Результат'].map((t,i)=>`<li${i+1===n?' aria-current="step"':''}><button type="button" data-go="${i+1}"><b>${i+1}</b>${t}</button></li>`).join('')}</ol>`;
const head=(t,n)=>`${n?steps(n):''}<h1 tabindex="-1">${t}</h1>`;
const seg=(name,L,on,lab)=>`<div class="seg" role="radiogroup" aria-label="${lab}">${L.map((t,i)=>`<button type="button" role="radio" data-${name}="${i}" data-f="${name}${i}" aria-checked="${i===on}">${t}</button>`).join('')}</div>`;
const sw=(at,on,t)=>`<label class="sw"><input type="checkbox" ${at}${on?' checked':''}><i></i><span>${t}</span></label>`;
const arr='<svg class="ar" viewBox="0 0 10 16" aria-hidden="true"><path d="M2 2l6 6-6 6"/></svg>';
const link=s=>`<a href="${h(s.u)}" target="_blank" rel="noopener">${h(s.n)}</a>`;

/* ——— екрани ——— */
const SC={
 1:()=>`<div class="two s1">${head('Яка у вас квартира?',1)}<div class="pic" id="pic"></div><div class="ctl">
<div class="big"><output id="ar" for="sl">${grn(area())}</output> м²</div><input id="sl" class="range" type="range" min="20" max="120" step="1" value="${cl(Math.round(area()),20,120,50)}" style="--p2:${cl(Math.round(area()),20,120,50)-20}%" aria-label="Площа квартири, м²"><p class="ends"><span>20</span><span>120</span></p>
<p class="lab">Кімнат, без кухні</p><div class="seg num" role="radiogroup" aria-label="Кількість кімнат">${[1,2,3,4].map(k=>`<button type="button" role="radio" data-k="${k}" data-f="k${k}" aria-checked="${k===kim()}">${k}</button>`).join('')}</div>
<button type="button" class="txt" data-go="1r">Уточнити розміри кімнат</button></div></div>`,
 '1r':()=>{const r=S.rooms[sel??=0]||S.rooms[sel=0],num=(k,t)=>`<div class="stp"><span>${t}</span><button type="button" data-st="${k}" data-d="-0.1" aria-label="${t}: менше">−</button><input id="i_${k}" data-in="${k}" inputmode="decimal" autocomplete="off" value="${f2(r[k])}" aria-label="${t}, метрів"><button type="button" data-st="${k}" data-d="0.1" aria-label="${t}: більше">+</button></div>`;
  return `<div class="two s1">${head('Розміри кімнат')}<div class="pic" id="pic"></div><div class="ctl"><p class="lab">Натисніть кімнату на плані або тут</p><div class="chips">${S.rooms.map((x,i)=>`<button type="button" data-room="${i}" data-f="room${i}" aria-pressed="${i===sel}">${h(x.n)}</button>`).join('')}<label class="addr"><span>+ Додати</span><select id="add" aria-label="Додати кімнату"><option value=""></option>${Object.entries(KIND).map(([k,n])=>`<option value="${k}">${n}</option>`).join('')}</select></label></div>
<div class="rbox"><p class="rnm"><b>${h(r.n)}</b> <span id="rar">${f1(r.a*r.b)} м²</span>${S.rooms.length>1?'<button type="button" class="txt" data-del>Прибрати</button>':''}</p>${num('a','Довжина, м')}${num('b','Ширина, м')}<p class="msg" id="msg" role="alert"></p></div></div></div>`},
 2:()=>{const p=preI(),w=whoI();return `<div class="two s2">${head('Що робимо?',2)}<div class="cards" role="radiogroup" aria-label="Що робимо">${PRE.map(([n,t,on],i)=>`<button type="button" role="radio" class="card" data-pre="${i}" data-f="pre${i}" aria-checked="${i===p}"><span><b>${n}</b><small>${t}</small></span><em>${sho(price({on:{...ex(),...on}}))}</em></button>`).join('')}</div>
<div class="ctl"><p class="lab">Матеріали</p>${seg('lv',LV.map((n,i)=>`${n}<small>${sho(price({lv:i}))}</small>`),S.lv,'Рівень матеріалів')}<p class="lab">Хто робить</p>${seg('who',['Майстри','Частину сам','Усе сам'],w,'Хто робить')}
<button type="button" class="txt" data-go="2n">Налаштувати роботи${p<0||w<0?' (змінено)':''}</button></div></div>`},
 '2n':()=>{const F=cnt({on:{...S.on,...Object.fromEntries(WK.map(w=>[w,1]))}});return `<div class="one">${head('Налаштувати роботи')}<p class="sub">Зніміть те, чого не треба. «Сам» означає, що за цю роботу майстрам не платите.</p><ul class="list">${WK.filter(w=>w!=='meb'&&w!=='teh'&&(F.W[w].mat||F.W[w].work)).map(w=>{const on=!!(S.on[w]??1),x=(on?C:F).W[w],me=S.who[w]&&x.work,o=exp===w,[sk,why]=R.skl(w,C),hr=on?H[w].h:0;
  return `<li class="${on?'':'off'}"><div class="row"><label class="cb"><input type="checkbox" data-on="${w}" data-f="on${w}"${on?' checked':''} aria-label="${WORK[w].n}"></label><button type="button" class="nm" data-x="${w}" data-f="x${w}" aria-expanded="${o}"><b>${WORK[w].n}</b><small>${uah(x.mat+(me?0:x.work))}</small></button>${x.work?`<button type="button" class="me" data-me="${w}" data-f="me${w}" aria-pressed="${!!me}">Сам</button>`:''}</div>${o?`<div class="more"><p>${WORK[w].a?h(WORK[w].a)+'. ':''}Матеріали ${uah(x.mat)}, робота ${uah(x.work)}.</p>${x.work&&on?`<p><b>${TN[sk]}.</b> ${h(why)}</p>${hr?`<p>Самому близько ${np(Math.round(hr*S.me.sp),'годин')}. ${tool(w)}</p>`:''}`:''}</div>`:''}</li>`}).join('')}</ul>${S.rooms.some(r=>r.dv.some(d=>d[2]===2))?sw('data-on="vh"',S.on.vh,'Міняти й вхідні двері'):''}</div>`},
 3:()=>{const z=sums(C),P=plan(),W=C.W,g=L=>L.reduce((q,k)=>q+W[k].mat,0),fit=g(['dvr','san','kit','sve']),fu=S.on.meb||S.on.teh,A=cnt({on:{...S.on,meb:1,teh:1}}),B=cnt({on:{...S.on,meb:0,teh:0}}),fp=sums(A).all-sums(B).all;
  const L=[['Матеріали на підлогу, стіни й стелю',g(['sht','scr','gkl','hyd','til','shp','niv','far','mic','pid','pli'])],['Двері, санвузол, кухня, світло',fit],fu&&['Меблі й техніка',g(['meb','teh'])],['Робота майстрів',z.work],z.tool&&['Інструмент для вас',z.tool],z.rz&&[`Запас ${S.rz}${E}% на несподіване`,z.rz]].filter(x=>x&&x[1]);
  return `<div class="two s3">${head('Скільки це буде',3)}<div class="sum"><p class="tot"><span id="tot">${uah(z.all)}</span></p><p class="sub">${np(P.weeks,'тижнів')}, ${f1(area())}${E}м², ${['економ','середній рівень','дорожчий рівень'][S.lv]}</p><dl>${L.map(([a,b])=>`<div><dt>${a}</dt><dd>${grn(b)}</dd></div>`).join('')}</dl>${sw('data-fu data-f="fu"',fu,`Меблі й техніка <b>${fu?'у сумі':'+'+E+uah(fp)}</b>`)}</div>
<div class="ctl"><div class="pic" id="pic"></div><div class="go3"><button type="button" data-go="por"><b>Порядок робіт</b><small>до ${dt(P.end-1)}</small>${arr}</button><button type="button" data-go="pod"><b>Поділитись</b><small>посиланням або на папері</small>${arr}</button></div><button type="button" class="txt" data-go="vaz">Важливо знати</button></div></div>`},
 kup:()=>{const P=plan(),got=C.buy.filter(b=>buy[bk(b)]).reduce((q,b)=>q+b.s,0);let f=0;return `<div class="one">${head('Список покупок')}<p class="sub">${got?`Куплено на ${uah(got)}, лишилось ${uah(C.mat-got)}`:`Разом ${uah(C.mat)}. Кількість уже в цілих пачках`}</p><ul class="list">${P.list.map(z=>{const a=C.buy.filter(b=>b.w===z.w).sort((x,y)=>y.s-x.s);if(!a.length)return '';const o=exp==null?!f++:exp===z.w,k=a.filter(b=>buy[bk(b)]).length;
  return `<li><button type="button" class="nm wide" data-x="${o?'-':z.w}" data-f="x${z.w}" aria-expanded="${o}"><span><b>${WORK[z.w].n}</b><small>${k===a.length?'усе куплено':`купити до ${dt(z.s)}${k?`, є ${k} з ${a.length}`:''}`}</small></span><em>${grn(a.reduce((q,b)=>q+b.s,0))}</em></button>${o?`<ul class="buy">${a.map(b=>`<li><label class="cb"><input type="checkbox" data-buy="${h(bk(b))}" data-f="b${h(b.key)}"${buy[bk(b)]?' checked':''}><span><b>${lnk(b)}</b><small>${h(qty(b))}</small></span><em>${grn(b.s)}</em></label></li>`).join('')}</ul>`:''}</li>`}).join('')}</ul><p class="note">Ціни орієнтовні, на ${D.date.split('-').reverse().join('.')}.</p></div>`},
 por:()=>{const P=plan(),me=P.list.some(z=>z.c),X=v=>v/P.end*100;return `<div class="one">${head('Порядок робіт')}<p class="sub">${np(P.weeks,'тижнів')}, до ${dt(P.end-1)}. Спершу проводка й труби, їх у сумі немає.</p><div class="opt"><label>Починаємо <input type="date" id="dst" value="${iso8(day0())}"></label>${me?`<label>Я працюю <select data-set="day"><option value="0">у вихідні</option><option value="1"${S.me.day?' selected':''}>щодня</option></select></label><label>Нас <select data-set="ppl"><option value="1">один</option><option value="2"${S.me.ppl===2?' selected':''}>двоє</option></select></label>`:''}</div>
<ol class="list ord">${P.list.map((z,i)=>{const o=exp===z.w,dry=z.p&&P.list.some(q=>q.d.includes(z.w)&&q.s>=z.e);return `<li><button type="button" class="nm wide" data-x="${o?'-':z.w}" data-f="x${z.w}" aria-expanded="${o}"><i class="no">${i+1}</i><span><b>${WORK[z.w].n}</b><small>${dt(z.s)}${z.e-z.s>1?' – '+dt(z.e-1):''}${dry?`, потім сохне ${np(z.p,'днів')}`:''}</small><i class="tl"><i class="${z.c?'my':''}" style="left:${X(z.s)}%;width:${Math.max(1,X(z.e-z.s))}%"></i>${dry?`<i class="dry" style="left:${X(z.e)}%;width:${Math.min(100-X(z.e),X(z.p))}%"></i>`:''}</i></span></button>${o?`<div class="more"><p>${z.c?'Робите ви':'Роблять майстри'}, ${np(z.n,'днів')}.${z.c?' '+tool(z.w):''}</p>${z.why?`<p>${h(z.why)}</p><p class="src">${z.src.map(x=>/epicentrk/.test(x.u)?h(x.n):link(x)).join(', ')}</p>`:''}</div>`:''}</li>`}).join('')}</ol></div>`},
 pod:()=>`<div class="one">${head('Поділитись')}<p class="sub">За посиланням відкриється ця сама квартира з вашим вибором.</p><div class="go3 col">${navigator.share?`<button type="button" data-do="share"><b>Надіслати</b><small>у месенджер або поштою</small>${arr}</button>`:''}<button type="button" data-do="link"><b>Скопіювати посилання</b><small id="cpm">на цей розрахунок</small>${arr}</button><button type="button" data-do="text"><b>Скопіювати список покупок</b><small id="ctm">текстом, для нотаток</small>${arr}</button><button type="button" data-do="print"><b>Надрукувати</b><small>сума, порядок і покупки на А4</small>${arr}</button></div></div>`,
 vaz:()=>{const m=C.buy.filter(b=>b.pool||/^gk/.test(b.g)).reduce((q,b)=>q+(b.u==='кг'?b.n*b.pk:/^gk/.test(b.g)?b.n*(b.g==='gk2'?23.1:22.2):0),0),
  L=[['Чого в сумі немає',`<p>Проводка й щиток, труби, опалення, вікна, перегородки, прибирання старого, доставка, підйом і вивіз сміття.${m>500?` Самі суміші й гіпсокартон важать близько ${f1(m/1000)}${E}т.`:''}</p>`],
  ['Чого не робити самому',`<p><b>Газ.</b> Міняти й під’єднувати плиту чи колонку може лише організація з дозволом. ${link(SRC.gaz)}, п. 5.5.</p><p><b>Стояки.</b> У спільні мережі будинку втручатися не можна. ${link(SRC.voda)}, п. 49.</p><p><b>Лічильник.</b> Пломби мають лишитися цілі, більшу потужність погоджують. ${link(SRC.el)}, п. 5.5.5. Щиток і нові лінії радимо віддати електрику.</p><p><b>Несучі стіни.</b> Не можна робити нічого, від чого слабшає будинок. ${link(SRC.p76)}, п. 1.4.4.</p>`],
  ['Звідки ціни',`<p>Матеріали: ціни магазинів на ${D.date.split('-').reverse().join('.')}, орієнтовно. Робота: середні розцінки з <a href="https://www.rabotniki.ua/uk" target="_blank" rel="noopener">Rabotniki.ua</a>, у вашому місті може бути інакше.</p>`],
  ['Звідки строки',`<p>Українські норми праці: ${[SRC.n11,SRC.n15,SRC.n10].map(link).join(', ')}. Майстрів двоє, працюють у будні по 8 годин. Для себе беріть удвічі більше часу, це наша оцінка. Скільки сохне, написали виробники сумішей: дивіться «Порядок робіт».</p>`],
  ['Наскільки точні розміри',`<p>${own()?'Частину розмірів вписали ви, решту':'Розміри кімнат'} склала сторінка за площею. Точніше буде, якщо вписати свої. Стеля ${f2(S.h)}${E}м.</p><div class="stp"><span>Висота стелі, м</span><button type="button" data-st="H" data-d="-0.05" aria-label="Нижче">−</button><input id="i_H" data-in="H" inputmode="decimal" value="${f2(S.h)}" aria-label="Висота стелі, метрів"><button type="button" data-st="H" data-d="0.05" aria-label="Вище">+</button></div><p class="msg" id="msg" role="alert"></p>`]];
  return `<div class="one">${head('Важливо знати')}<ul class="list">${L.map(([t,b],i)=>{const o=exp===i||exp==null&&!i;return `<li><button type="button" class="nm wide" data-x="${o?'-':i}" data-f="x${i}" aria-expanded="${o}"><span><b>${t}</b></span></button>${o?`<div class="more">${b}</div>`:''}</li>`}).join('')}</ul></div>`}
};
const ex=()=>({vh:S.on.vh||0,meb:S.on.meb||0,teh:S.on.teh||0}),bk=b=>b.g+'|'+b.n;
const price=o=>{const X=cnt(o);return sums(X,whoI()===1?easy(X):S.who).all};
const tool=w=>{const L=R.tools(H,{[w]:1},S.me).filter(t=>t.r);return L.length?`Інструмент: ${L.map(t=>t.n.toLowerCase()+(t.rent||!t.b?`, оренда ${uah(t.r*t.d)}`:`, купити від ${uah(t.b)}`)).join('; ')}.`:''};
/* нижня смуга: зліва «Назад», справа головна кнопка */
const BAR={1:[null,'Далі','2'],'1r':['1','Готово','1'],2:['1','Далі','3'],'2n':['2','Готово','2'],3:['2','Список покупок','kup'],kup:['3','Порядок робіт','por'],por:['3','Поділитись','pod'],pod:['3','До результату','3'],vaz:['3','До результату','3']};

let shown=null;
function draw(){calc();const A=document.activeElement,f=A?.dataset?.f,a=$('#app'),y=scrollY;a.className='app v'+V;a.innerHTML=SC[V]();const [b,t,n]=BAR[V];
  $('#bar').innerHTML=`<div>${b?`<button type="button" class="back" data-go="${b}" data-back>Назад</button>`:''}${V==='2n'||V==='2'?`<p>${uah(sums(C).all)}</p>`:''}<button type="button" class="next" data-go="${n}">${t}</button></div>`;pic();
  if(shown!==V){scrollTo(0,0);if(shown!=null)$('h1').focus({preventScroll:true});shown=V;document.title=$('h1').textContent+'. Мій ремонт, Mark88x'}else{scrollTo(0,y);if(f)$(`[data-f="${CSS.escape(f)}"]`)?.focus({preventScroll:true})}}
const pic=()=>{const p=$('#pic');if(p)iso(p,S.rooms,{sel:V==='1r'?sel:null,lab:V!=='3'})};
function go(v,back){if(v===V)return;exp=null;if(v==='1r'&&sel==null)sel=0;V=v;clearTimeout(st);history.pushState(null,'',url(v));draw()}
const upd=()=>{save();draw()};
/* число з поля: погане лишаємо в полі, поруч кажемо чому, у рахунку стоїть попереднє */
function size(k,v,typing){const m=$('#msg'),i=$('#i_'+k);if(k==='H'){const ok=v>=2&&v<=5;i.setAttribute('aria-invalid',!ok);m.textContent=ok?'':'Стеля буває від 2 до 5 м.';if(ok){S.h=v;S.rooms.forEach(r=>r.h=v);if(!typing)i.value=f2(v);save();calc()}return}
  const r=structuredClone(S.rooms[sel]);r[k]=v;const e=R.check(r);i.setAttribute('aria-invalid',!!e.length);if(e.length){m.innerHTML=h(e[0][1])+(e[0][2]?` <button type="button" class="txt" data-fix="${e[0][2]}" data-fk="${e[0][0]}">Так, ${f2(e[0][2])}</button>`:'');pic();return}
  m.textContent='';r.ap=0;if(r.t==='kitchen')r.kt=Math.min(3,Math.max(r.a,r.b));S.rooms[sel]=r;if(!typing)i.value=f2(v);$('#rar').textContent=f1(r.a*r.b)+' м²';pic();save()}
const num=v=>{const x=parseFloat(String(v).replace(',','.').replace(/\s/g,''));return Number.isFinite(x)?x:NaN};
/* площа: свої розміри зберігаємо й розтягуємо всі кімнати разом, інакше складаємо квартиру заново */
function setA(A,k){if(own()&&k==null){const q=Math.sqrt(A/area());for(const r of S.rooms){r.a=cl(Math.round(r.a*q*100)/100,.8,20,3);r.b=cl(Math.round(r.b*q*100)/100,.8,20,3)}}else{let n=k??kim();if(k&&A<MINA[k])A=MINA[k];while(!k&&n>1&&A<MINA[n])n--;S.rooms=build(A,n,S.h);sel=null}return A}
async function copy(t,id,was){let ok=true;try{await navigator.clipboard.writeText(t)}catch{const a=document.createElement('textarea');a.value=t;a.style.cssText='position:fixed;opacity:0';document.body.append(a);a.select();ok=document.execCommand('copy');a.remove()}const e=$(id);if(e){e.textContent=ok?'Скопійовано':'Не вдалося, спробуйте ще раз';setTimeout(()=>{if(e.isConnected)e.textContent=was},2000)}}
const share=()=>location.origin+location.pathname+url('3'),ttl=()=>`Ремонт ${f1(area())} м², ${LV[S.lv].toLowerCase()}: ${uah(sums(C).all)}, ${np(plan().weeks,'тижнів')}`.replace(/\u00a0/g,' ');
function text(){const P=plan(),o=[ttl(),''];for(const z of P.list){const a=C.buy.filter(b=>b.w===z.w);if(a.length)o.push(`${WORK[z.w].n}, купити до ${dt(z.s)}:`,...a.map(b=>`- ${nam(b)}, ${qty(b)}, ${uah(b.s)}`),'')}o.push(`Разом матеріали: ${uah(C.mat)}. Ціни орієнтовні.`);return o.join('\n').replace(/\u00a0/g,' ')}
function print_(){const P=plan(),z=sums(C),e=document.createElement('div');e.className='paper';e.innerHTML=`<h1>${ttl()}</h1><p>${S.rooms.map(r=>`${h(r.n)} ${f2(r.a)} × ${f2(r.b)} м`).join('; ')}.</p><table><tr><th>Робота</th><th>Коли</th><th>Хто</th><th>Матеріали</th><th>Робота</th></tr>${P.list.map(x=>`<tr><td>${WORK[x.w].n}</td><td>${dt(x.s)}${x.e-x.s>1?' – '+dt(x.e-1):''}</td><td>${C.W[x.w].work?x.c?'сам':'майстри':''}</td><td>${grn(C.W[x.w].mat)}</td><td>${x.c?'':grn(C.W[x.w].work)}</td></tr>`).join('')}</table><p>${z.tool?`Інструмент ${uah(z.tool)}. `:''}${z.rz?`Запас ${S.rz} % ${uah(z.rz)}. `:''}<b>Усього ${uah(z.all)}.</b> Без проводки, труб, опалення, вікон, доставки й вивозу сміття.</p><h2>Що купити</h2><table>${P.list.map(x=>{const a=C.buy.filter(b=>b.w===x.w);return a.length?`<tr><th colspan="2">${WORK[x.w].n}, до ${dt(x.s)}</th><th></th></tr>${a.map(b=>`<tr><td>${buy[bk(b)]?'☑':'☐'} ${h(nam(b))}</td><td>${h(qty(b))}</td><td>${grn(b.s)}</td></tr>`).join('')}`:''}).join('')}</table><p>Ціни орієнтовні, на ${D.date.split('-').reverse().join('.')}.</p>`;
  document.body.append(e);document.documentElement.classList.add('prn');addEventListener('afterprint',()=>setTimeout(()=>{e.remove();document.documentElement.classList.remove('prn')},1200),{once:true});window.print()}

document.addEventListener('click',e=>{const t=e.target.closest('button,[data-room]');if(!t||!D||!t.closest('#app,#bar'))return;const d=t.dataset;
  if(d.go)go(d.go);else if(d.k){setA(Math.round(area()),+d.k);upd()}
  else if(d.room!=null){sel=+d.room;if(V==='1')go('1r');else if(V==='1r')draw()}
  else if(d.st){const k=d.st,v=k==='H'?S.h:S.rooms[sel][k];size(k,Math.round((v+ +d.d)*100)/100)}
  else if(d.fix){const k=d.fk;$('#i_'+k).value=f2(+d.fix);size(k,+d.fix)}
  else if(d.del!=null){S.rooms.splice(sel,1);S.rooms.forEach(r=>r.ap=0);sel=0;upd()}
  else if(d.pre){S.on={...ex(),...PRE[+d.pre][2]};upd()}else if(d.lv){const w=whoI();S.lv=+d.lv;if(w===1){calc();S.who=easy(C)}upd()}else if(d.who){S.who=[{},easy(C),all()][+d.who];upd()}
  else if(d.me){if(S.who[d.me])delete S.who[d.me];else S.who[d.me]=1;upd()}
  else if(d.x!=null){exp=d.x==='-'?'':/^\d$/.test(d.x)?+d.x:exp===d.x?'':d.x;const y=t.getBoundingClientRect().top;draw();const n=$(`[data-f="${t.dataset.f}"]`);if(n)scrollBy({top:n.getBoundingClientRect().top-y,behavior:'instant'})}
  else if(d.do==='link')copy(share(),'#cpm','на цей розрахунок');else if(d.do==='text')copy(text(),'#ctm','текстом, для нотаток');else if(d.do==='print')print_();else if(d.do==='share')navigator.share({title:ttl(),url:share()}).catch(()=>{})});
document.addEventListener('input',e=>{const t=e.target;if(t.id==='sl'){setA(+t.value);$('#ar').textContent=t.value;const k=kim();document.querySelectorAll('[data-k]').forEach(b=>b.setAttribute('aria-checked',+b.dataset.k===k));t.style.setProperty('--p2',(t.value-20)+'%');if(!pic.q)pic.q=requestAnimationFrame(()=>{pic.q=0;pic()});save()}else if(t.dataset?.in)size(t.dataset.in,num(t.value),true)});
document.addEventListener('change',e=>{const t=e.target,d=t.dataset;if(!d||!D)return;if(d.on){S.on[d.on]=t.checked?1:0;upd()}else if(d.fu!=null){S.on.meb=S.on.teh=t.checked?1:0;upd()}else if(d.set){S.me[d.set]=+t.value;upd()}else if(t.id==='dst'){if(t.value){S.st=t.value;upd()}}
  else if(d.buy){if(t.checked)buy[d.buy]=1;else delete buy[d.buy];try{localStorage.setItem('rem_kup',JSON.stringify(buy))}catch{}if(exp==null)exp=C.buy.find(b=>bk(b)===d.buy).w;draw()}
  else if(t.id==='add'&&t.value){const z=build(70,3,S.h).find(r=>r.t===t.value);S.rooms.push({...z,ap:0});sel=S.rooms.length-1;upd()}});
document.addEventListener('keydown',e=>{const t=e.target;if(t.dataset?.in&&(e.key==='ArrowUp'||e.key==='ArrowDown')){e.preventDefault();document.querySelector(`[data-st="${t.dataset.in}"][data-d${e.key==='ArrowUp'?':not([data-d^="-"])':'^="-"'}]`)?.click()}
  else if(t.getAttribute?.('role')==='radio'&&/^Arrow/.test(e.key)){e.preventDefault();const L=[...t.parentElement.children],n=L[(L.indexOf(t)+(/Right|Down/.test(e.key)?1:-1)+L.length)%L.length],f=n.dataset.f;n.click();$(`[data-f="${f}"]`)?.focus()}else if(t.closest?.('g[data-room]')&&(e.key==='Enter'||e.key===' ')){e.preventDefault();t.dispatchEvent(new MouseEvent('click',{bubbles:true}))}});
addEventListener('popstate',()=>{if(!D)return;read();exp=null;sel??=0;if(sel>=S.rooms.length)sel=0;draw()});let ww=innerWidth;addEventListener('resize',()=>{if(innerWidth!==ww){ww=innerWidth;pic()}});

async function start(){try{D=await fetch(new URL('../i/kosht.json',import.meta.url)).then(r=>{if(!r.ok)throw 0;return r.json()})}catch{$('#app').innerHTML='<p class="wait">Ціни не завантажились. <button type="button" class="txt" id="again">Спробувати ще раз</button></p>';$('#again').onclick=start;return}
  read(true);draw();window.REM={S:()=>S,C:()=>C,V:()=>V}}
start();
