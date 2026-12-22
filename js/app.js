import {sunAt,toMs,kyivNow,dayCurve,side,sideIn,hm,dur} from './sun.js';
import {Geo,segDist} from './geo.js';
import {Stage} from './stage.js';
const $=i=>document.getElementById(i),R=Math.PI/180,calm=matchMedia('(prefers-reduced-motion:reduce)').matches,now=kyivNow();
const HOME={lat:49.803428,lng:24.007602,az:239,floor:8};
const S={D:{y:now.y,m:now.m,d:now.d},min:840,...HOME,room:0,col:{}};
{const h=new URLSearchParams(location.hash.slice(1)),n=(k,a,b)=>{const v=parseFloat(h.get(k));return v>=a&&v<=b?v:null};const la=n('lat',44,53),lo=n('lng',22,41);if(la&&lo){S.lat=la;S.lng=lo;S.az=n('az',0,360)??S.az;S.floor=n('f',1,30)??S.floor;S.min=n('t',0,1439)??S.min;S.shared=true;const d=/^(\d{4})-(\d\d?)-(\d\d?)$/.exec(h.get('d')||'');if(d)S.D={y:+d[1],m:+d[2],d:+d[3]}}}

/* кімнати: код, назва, підпис, камера (x,y → ціль), лінза, центр вікна від середини фасаду (м) або null */
const ROOMS=[['living','Вітальня',84,440,290,60,21,-1.7],['tv','Телевізор',372,470,110,70,21,-1.7],['kitchen','Кухня',272,44,120,420,21,-1.7],['bed','Спальня',474,346,640,110,18.5,2.2],['bath','Санвузол',424,632,655,440,17.5,null]];
const WIN=[{x0:65,x1:335,z0:.05,z1:2.38,room:[0,0,400,500]},{x0:500,x1:680,z0:.8,z1:2.38,room:[412,0,740,420]}];
const PAL={r:['Диван',[.66,.61,.53],[['Льон',''],['Шавлія','#8a9a80'],['Глина','#b4714f'],['Синій','#4d6380'],['Графіт','#5a5a5c']]],g:['Стіни',[.80,.775,.725],[['Теплі білі',''],['Шавлія','#c3cdb9'],['Рожева глина','#dcb9a6'],['Блакитні','#bccbd6'],['Сірі','#b9b9b6']]],l:['Фасади',[.56,.505,.43],[['Кашемір',''],['Білі','#eeece6'],['Зелені','#5f7566'],['Сині','#4a5f78'],['Чорні','#3d3c3b']]]};
const BED=['Стіна за ліжком',[.335,.345,.285],[['Олива',''],['Глина','#a4694d'],['Синя','#48607a'],['Світла','#cfc6b6'],['Графіт','#4f5052']]];

/* ---------- сонце у вікні ---------- */
let G=null,hz=[null,null],opp=null;
const rel=a=>((a-S.az+540)%360)-180;
const inWin=(i,s)=>{if(i===null||s.alt<.6||Math.cos(rel(s.az)*R)<.06)return false;const h=hz[i];if(!h)return true;const a=(s.az+360)%360,k=Math.floor(a),t=a-k;return s.alt>h.H[k]*(1-t)+h.H[(k+1)%360]*t};
function spans(D,i){const o=[];let st=null;for(let m=180;m<=1380;m+=5){const v=inWin(i,sunAt(toMs(D,m),S.lat,S.lng));if(v&&st===null)st=m;if(!v&&st!==null){if(m-st>5)o.push([st,m]);st=null}}return o}
const sum=o=>o.reduce((s,a)=>s+a[1]-a[0],0);

/* ---------- тема сторінки ---------- */
const mixc=(L,x)=>{let i=0;while(i<L.length-2&&x>L[i+1][0])i++;const a=L[i],b=L[i+1],t=Math.max(0,Math.min(1,(x-a[0])/(b[0]-a[0]))),p=(h,k)=>parseInt(h.slice(k,k+2),16);return'rgb('+[1,3,5].map(k=>Math.round(p(a[1],k)+(p(b[1],k)-p(a[1],k))*t)).join(' ')+')'};
function theme(s){const r=document.documentElement,dark=s.alt<-1.5;r.classList.toggle('dark',dark);const set=(k,v)=>r.style.setProperty(k,v),a=s.alt;
  set('--s1',mixc(dark?[[-14,'#070d1e'],[-6,'#16234a'],[-1.5,'#33477f']]:[[-1.5,'#7f9fcb'],[6,'#8dbbe4'],[22,'#6fb1ea']],a));
  set('--s2',mixc(dark?[[-14,'#101a35'],[-6,'#3d3a68'],[-1.5,'#8d5f7f']]:[[-1.5,'#f3b08f'],[5,'#fbd3ae'],[14,'#d5e8f6'],[30,'#cfe6f8']],a))}

/* ---------- компас із планом ---------- */
const cx=370,cy=320,RR=640,P=(a,r=RR)=>[cx+r*Math.sin(a*R),cy-r*Math.cos(a*R)],arc=(a,b,r)=>{const p=P(a,r),q=P(b,r);let d=(b-a+360)%360;return`M${p}A${r} ${r} 0 ${d>180?1:0} 1 ${q}`};
$('dial').innerHTML=`<defs>${WIN.map((w,i)=>`<clipPath id="k${i}"><rect x="${w.room[0]}" y="${w.room[1]}" width="${w.room[2]-w.room[0]}" height="${w.room[3]-w.room[1]}"/></clipPath>`).join('')}<clipPath id="kp"><rect x="-59.7" y="-49.6" width="859.4" height="739.2" rx="26"/></clipPath><radialGradient id="sg"><stop offset="0" stop-color="#fff6cf"/><stop offset=".45" stop-color="#ffc21f"/><stop offset="1" stop-color="#ffb000" stop-opacity="0"/></radialGradient></defs>
<circle class="ring" cx="${cx}" cy="${cy}" r="${RR}"/><path id="darc" class="darc"/><g id="lets"></g><g clip-path="url(#kp)"><image id="ptop" href="i/top.jpg" x="-59.7" y="-49.6" width="859.4" height="739.2" preserveAspectRatio="none"/><image id="pdr" href="i/plan_crop.png" x="-59.7" y="-49.6" width="859.4" height="739.2" preserveAspectRatio="none" style="display:none"/><rect id="pnight" x="-60" y="-50" width="860" height="740"/></g>
<g id="pat"></g><line id="ray"/><g id="cams"></g><circle id="grab" cx="${cx}" cy="${cy}" r="${RR}" fill="none" stroke="transparent" stroke-width="150"/><g id="sund"><circle r="105" fill="url(#sg)"/><circle r="38" fill="#ffc21f"/></g>`;
let kk=.913;
function cams(){$('cams').innerHTML=ROOMS.map((c,i)=>{const X=x=>cx+(x-cx)*kk,Y=y=>cy+(y-cy)*kk,x=X(c[2]),y=Y(c[3]),a=Math.atan2(c[5]-c[3],c[4]-c[2]),f=Math.atan(18/c[6]),r=170,p=s=>`${x+r*Math.cos(a+s*f)} ${y+r*Math.sin(a+s*f)}`;return`<g class="cam${i==S.room?' on':''}" data-i="${i}" tabindex="0" role="button" aria-label="Подивитись: ${c[1]}"><path d="M${x} ${y}L${p(-1)}A${r} ${r} 0 0 1 ${p(1)}Z"/><circle class="h" cx="${x}" cy="${y}" r="74"/><circle class="b" cx="${x}" cy="${y}" r="36"/><path class="i" d="M${x-17} ${y-10}h22v20h-22zM${x+8} ${y-3}l10 -7v20l-10 -7z"/></g>`}).join('')}
function dial(s,dc){
  $('lets').innerHTML=[['Пн',0],['Сх',90],['Пд',180],['Зх',270]].map(([t,a])=>{const p=P(rel(a),RR);return`<g class="lt${a==0?' n':''}"><circle cx="${p[0]}" cy="${p[1]}" r="50"/><text x="${p[0]}" y="${p[1]+16}">${t}</text></g>`}).join('')+[45,135,225,315].map(a=>{const p=P(rel(a),RR-22),q=P(rel(a),RR+22);return`<line class="tk" x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}"/>`}).join('');
  if(dc.rise!==null&&dc.set!==null)$('darc').setAttribute('d',arc(rel(sunAt(toMs(S.D,dc.rise),S.lat,S.lng).az),rel(sunAt(toMs(S.D,dc.set),S.lat,S.lng).az),RR));
  const r=rel(s.az),p=P(r),up=s.alt>0;$('sund').setAttribute('transform',`translate(${p[0]} ${p[1]})`);$('sund').style.display=up?'':'none';const on=[inWin(0,s),inWin(1,s)],L=$('ray');const q=P(r,430);for(const[k,v]of[['x1',p[0]],['y1',p[1]],['x2',q[0]],['y2',q[1]]])L.setAttribute(k,v);L.style.display=up?'':'none';L.setAttribute('class',on[0]||on[1]?'on':'');
  const X=x=>cx+(x-cx)*kk,Y=y=>cy+(y-cy)*kk;$('pat').setAttribute('transform',`translate(${cx*(1-kk)} ${cy*(1-kk)}) scale(${kk})`);
  $('pat').innerHTML=WIN.map((w,i)=>{let o=`<line class="wn${on[i]?' on':''}" x1="${w.x0}" y1="-14" x2="${w.x1}" y2="-14"/>`;if(on[i]){const t=100/Math.tan(Math.max(s.alt,1.2)*R),dx=-Math.sin(r*R),dy=Math.cos(r*R),A=w.z0*t,B=Math.min(w.z1*t,3000),q=(x,d)=>`${(x+dx*d).toFixed(1)},${(dy*d).toFixed(1)}`;o+=`<polygon clip-path="url(#k${i})" points="${q(w.x0,A)} ${q(w.x1,A)} ${q(w.x1,B)} ${q(w.x0,B)}"/>`}return o}).join('');
  $('pnight').style.opacity=s.alt<-1.5?.5:s.alt<6?.16:0;
}
{const g=$('grab');let d=null;const ang=e=>{const b=$('dial').getBoundingClientRect();return Math.atan2(e.clientX-b.x-b.width/2,-(e.clientY-b.y-b.height/2))/R};
g.addEventListener('pointerdown',e=>{d=[ang(e),S.az];g.setPointerCapture(e.pointerId);e.preventDefault()});g.addEventListener('pointermove',e=>{if(d)turn(d[1]-(ang(e)-d[0]),true)});for(const n of['pointerup','pointercancel'])g.addEventListener(n,()=>{if(d){d=null;settle()}})}
const hit=e=>{const g=e.target.closest('.cam');if(g)room(+g.dataset.i)};$('dial').addEventListener('click',hit);$('dial').addEventListener('keydown',e=>{if(e.key=='Enter'||e.key==' '){const g=e.target.closest('.cam');if(g){e.preventDefault();hit(e)}}});
$('t3').onclick=$('td').onclick=e=>{const d=e.currentTarget.id=='td';$('pdr').style.display=d?'':'none';$('t3').setAttribute('aria-pressed',!d);$('td').setAttribute('aria-pressed',d);kk=d?1:.913;cams();light()};
$('tl').onclick=()=>{turn(S.az-15);settle()};$('tr').onclick=()=>{turn(S.az+15);settle()};

/* ---------- кадр ---------- */
const st=new Stage($('cv'));
function modeOf(s){const w=ROOMS[S.room][7];if(w===null)return'';if(s.alt<-1.5)return'_night';const i=S.room==3?1:0;if(inWin(i,s))return s.alt<9?'_gold':'';if(s.alt<2.5&&Math.abs(rel(s.az))<95)return'_gold';return'_soft'}
const SAY={'':'Сонце світить у вікно.','_soft':'Прямого сонця зараз немає.','_gold':'Низьке сонце, тепле світло.','_night':'За вікном темно, світять лампи.'};
function shot(s){const c=ROOMS[S.room],m=modeOf(s);st.show(`i/${c[0]}${m}.jpg`,`i/${c[0]}_mask.png`);$('cv').style.filter=m=='_soft'&&s.alt<9?`brightness(${(.74+.26*Math.max(0,s.alt+1.5)/10.5).toFixed(2)})`:'';$('cv').setAttribute('aria-label',c[1]);$('say').textContent=c[7]===null?'Тут немає вікна, тож світло завжди однакове.':SAY[m]}
function room(i){S.room=i;[...$('tabs').children].forEach((b,j)=>b.setAttribute('aria-pressed',j==i));document.querySelectorAll('.cam').forEach((g,j)=>g.classList.toggle('on',j==i));swatches();light();warm()}
let wt;function warm(){clearTimeout(wt);wt=setTimeout(()=>{const c=ROOMS[S.room];if(c[7]!==null)for(const m of['','_soft','_gold','_night'])st.load(`i/${c[0]}${m}.jpg`).catch(()=>{})},1500)}
$('tabs').innerHTML=ROOMS.map((c,i)=>`<button aria-pressed="${!i}" data-i="${i}">${c[1]}</button>`).join('');$('tabs').onclick=e=>{const b=e.target.closest('button');if(b)room(+b.dataset.i)};
function swatches(){const has={living:['r','g','l'],tv:['g'],kitchen:['l','g'],bed:['b','g','l'],bath:['g']}[ROOMS[S.room][0]];
  for(const c of'rgl'){const b=c=='r'&&S.room==3?'b':c,d=b=='b'?BED:PAL[c];st.tint(c,S.col[b]||'',d[1])}
  $('sw').innerHTML=has.map(k=>{const d=k=='b'?BED:PAL[k],b0={r:'#d3cab9',g:'#e8e4dc',l:'#c6bdae',b:'#84857a'}[k];return`<div class="sg" role="group" aria-label="${d[0]}"><span>${d[0]}</span><div>${d[2].map(([n,h])=>`<button data-k="${k}" data-h="${h}" aria-pressed="${(S.col[k]||'')==h}" aria-label="${n}" title="${n}" style="--c:${h||b0}"></button>`).join('')}</div></div>`}).join('')}
$('sw').onclick=e=>{const b=e.target.closest('button');if(!b)return;S.col[b.dataset.k]=b.dataset.h;const k=b.dataset.k,h=b.dataset.h;swatches();$('sw').querySelector(`[data-k="${k}"][data-h="${h}"]`).focus()};

/* ---------- шкала часу ---------- */
let dc;const Yv=a=>58-a*.72;
function curve(){dc=dayCurve(S.D,S.lat,S.lng);const p=dc.c.map((s,i)=>`${i*10} ${Yv(s.alt).toFixed(1)}`).join('L');$('dk').innerHTML=`<clipPath id="cu"><rect x="0" y="-20" width="1440" height="78"/></clipPath><path class="up" clip-path="url(#cu)" d="M0 58L${p}L1440 58Z"/><path class="ln" d="M${p}"/><line class="hz" x1="0" y1="58" x2="1440" y2="58"/>`+[0,1].map(i=>spans(S.D,i).map(a=>`<line class="sp" x1="${a[0]}" x2="${a[1]}" y1="${64+i*7}" y2="${64+i*7}"/>`).join('')).join('');
  $('hrs').innerHTML=[0,6,12,18,24].map(h=>`<span style="left:${h/24*100}%">${h}:00</span>`).join('');
  document.querySelectorAll('[data-d]').forEach(b=>{const v=b.dataset.d,D=v=='now'?now:{y:now.y,m:+v.split('-')[0],d:+v.split('-')[1]};b.setAttribute('aria-pressed',D.m==S.D.m&&D.d==S.D.d)});$('dt').value=`${S.D.y}-${String(S.D.m).padStart(2,'0')}-${String(S.D.d).padStart(2,'0')}`}
document.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{const v=b.dataset.d;setDay(v=='now'?{y:now.y,m:now.m,d:now.d}:{y:now.y,m:+v.split('-')[0],d:+v.split('-')[1]})});
$('dt').onchange=e=>{const v=e.target.value.split('-').map(Number);if(v[0]>1950&&v[0]<2100)setDay({y:v[0],m:v[1],d:v[2]})};
function setDay(D){S.D=D;curve();view&&view.season(D.m);light();year();save()}
$('rg').oninput=e=>{stop();S.min=+e.target.value;light()};$('rg').onchange=()=>save();
document.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{const t={rise:(dc.rise??360)+25,noon:dc.noon,set:(dc.set??1080)-25,night:1350}[b.dataset.t];go(t)});
let an=0;const stop=()=>{cancelAnimationFrame(an);an=0;$('play').setAttribute('aria-pressed',false)};
function go(t,ms=900){stop();if(calm){S.min=t;light();return save()}const a=S.min,t0=performance.now(),f=n=>{const k=Math.min(1,(n-t0)/ms),e=1-Math.pow(1-k,3);S.min=a+(t-a)*e;light();if(k<1)an=requestAnimationFrame(f);else{an=0;save()}};an=requestAnimationFrame(f)}
$('play').onclick=()=>{if(an)return stop();$('play').setAttribute('aria-pressed',true);let l=performance.now();const f=n=>{S.min=(S.min+Math.min(60,n-l)*.045)%1440;l=n;light();an=requestAnimationFrame(f)};an=requestAnimationFrame(f)};

/* ---------- усе, що залежить від часу ---------- */
let view=null,map=null,mk=null;
function light(){const s=sunAt(toMs(S.D,S.min),S.lat,S.lng);theme(s);dial(s,dc);shot(s);view&&view.sun(s.az,s.alt);
  $('rg').value=S.min;$('rg').setAttribute('aria-valuetext',hm(S.min));$('knob').style.left=S.min/14.4+'%';$('knob').style.top=Yv(s.alt)/80*60+'px';$('knob').classList.toggle('dn',s.alt<0);
  $('clock').textContent=hm(S.min);$('sunt').textContent=s.alt>0?`Сонце на ${sideIn(s.az)}, ${Math.round(s.alt)}° над горизонтом`:s.alt>-6?'Сутінки':'Сонце за горизонтом';
  const x=S.min/14.4,y=78-Math.max(-14,s.alt)*1.05;document.documentElement.style.setProperty('--sx',x+'vw');document.documentElement.style.setProperty('--sy',y+'vh');
  if(mk){const r=mk.querySelector('.mray');r.style.display=s.alt>0?'':'none';r.setAttribute('transform',`rotate(${s.az})`)}document.documentElement.classList.toggle('mapdark',s.alt<-1.5)}
function facts(){$('az').innerHTML=`Вікна виходять на <b>${side(S.az)}</b>`;const a=spans(S.D,0),t=sum(a);$('hrsun').innerHTML=t?`Сонце у вітальні <b>${a.map(q=>hm(q[0])+'–'+hm(q[1])).join(', ')}</b>, разом ${dur(t)}`:'Цього дня пряме сонце у вікна <b>не потрапляє</b>';
  $('opp').innerHTML=!G||!G.B.length?'Рахую будинки навколо…':opp<880?`Навпроти будинок за <b>${Math.round(opp)} м</b>`:'Навпроти <b>вільно</b> майже на кілометр';$('vside').textContent=`${S.floor} поверх, вікна на ${side(S.az)}`;
  mk&&mk.querySelector('.mrot').setAttribute('transform',`rotate(${S.az})`)}
function year(){const L=[['21 грудня',{y:S.D.y,m:12,d:21}],['20 березня',{y:S.D.y,m:3,d:20}],['21 червня',{y:S.D.y,m:6,d:21}]];if(!L.some(q=>q[1].m==S.D.m&&q[1].d==S.D.d))L.unshift([`${S.D.d}.${String(S.D.m).padStart(2,'0')}`,S.D]);
  const X=m=>(m-240)/1080*100;$('yr').innerHTML=L.map(([n,D])=>{const c=dayCurve(D,S.lat,S.lng),A=[spans(D,0),spans(D,1)];return`<div class="yr"><b>${n}</b><div class="yb"><i class="dl" style="left:${X(c.rise)}%;width:${X(c.set)-X(c.rise)}%"></i>${A.map((a,i)=>a.map(q=>`<i class="s${i}" style="left:${X(q[0])}%;width:${X(q[1])-X(q[0])}%" title="${hm(q[0])}–${hm(q[1])}"></i>`).join('')).join('')}</div><span>${sum(A[0])?dur(sum(A[0])):'без сонця'}</span><span>${sum(A[1])?dur(sum(A[1])):'без сонця'}</span></div>`}).join('');
  const D={y:S.D.y,m:3,d:22},b=Math.max(...[0,1].map(i=>sum(spans(D,i))));$('norm').textContent=b>=150?`22 березня виходить ${dur(b)} прямого сонця. Санітарна норма для житла 2 год 30 хв, цього досить.`:`22 березня виходить ${b?dur(b):'0 хв'} прямого сонця. Санітарна норма для житла 2 год 30 хв, цього замало.`}
function rays(){if(G&&G.B.length){const[x,y]=G.xy(S.lat,S.lng),z=(S.floor-1)*3+1.5,a=S.az*R;hz=[-1.7,2.2].map(o=>G.horizon(x+Math.sin(a)*.4+Math.cos(a)*o,y+Math.cos(a)*.4-Math.sin(a)*o,z));opp=1e9;for(let d=-20;d<=20;d++)opp=Math.min(opp,hz[0].D[(Math.round(S.az)+d+720)%360])}}
function settle(){rays();curve();facts();year();light();if(view&&G){const[x,y]=G.xy(S.lat,S.lng);view.place(x,y,S.az,S.floor)}save()}
function turn(a,q){S.az=(a%360+360)%360;light();facts();if(view&&G&&!q){const[x,y]=G.xy(S.lat,S.lng);view.place(x,y,S.az,S.floor)}}
let sv;function save(){clearTimeout(sv);sv=setTimeout(()=>{if(S.moved)history.replaceState(null,'','#'+link())},400)}
const link=()=>`lat=${S.lat.toFixed(6)}&lng=${S.lng.toFixed(6)}&az=${Math.round(S.az)}&f=${S.floor}&t=${Math.round(S.min)}&d=${S.D.y}-${S.D.m}-${S.D.d}`;
$('share').onclick=async()=>{const u=location.href.split('#')[0]+'#'+link();try{await navigator.clipboard.writeText(u);$('share').textContent='Посилання скопійовано'}catch(e){prompt('Скопіюйте посилання',u)}setTimeout(()=>$('share').textContent='Скопіювати посилання на це місце',2500)};

/* ---------- місце ---------- */
const CAT=[['Садочок',p=>p.s=='kindergarten'],['Школа',p=>p.s=='school'],['Університет',p=>p.s=='university'||p.s=='college'],['Супермаркет',p=>p.s=='supermarket'||p.s=='mall'],['Продукти',p=>['convenience','bakery','greengrocer','butcher'].includes(p.s)],['Аптека',p=>p.s=='pharmacy'],['Лікарня, поліклініка',p=>p.s=='hospital'||p.s=='clinic'],['Автобус, тролейбус',p=>p.s=='bus_stop'],['Трамвай, метро',p=>p.s=='tram_stop'||p.s=='subway'||p.s=='subway_entrance'],['Вокзал',p=>(p.c=='railway'&&(p.s=='station'||p.s=='halt'))||(p.s=='bus_station'&&/вокзал|станц/i.test(p.n))],['Парк',p=>p.s=='park'],['Майданчик',p=>p.s=='playground'],['Спорт',p=>['sports_centre','fitness_centre','swimming_pool','stadium'].includes(p.s)],['Пошта',p=>p.s=='post_office'||p.s=='parcel_locker']];
let near=[];const walk=d=>Math.max(1,Math.round(d*1.25/80)),dist=d=>d<995?Math.round(d/10)*10+' м':(d/1000).toFixed(1).replace('.',',')+' км';
function around(){if(!G)return;const[x,y]=G.xy(S.lat,S.lng),wd=G.done<G.total;near=CAT.map(([n,f])=>{let b=null;for(const p of G.pois)if(f(p)){const d=Math.hypot(p.x-x,p.y-y)-(p.n?25:0);if(!b||d<b.k)b={k:d,d:Math.hypot(p.x-x,p.y-y),p}}return{n,b:b&&b.d<2400?b:null}});
  $('nr').innerHTML=near.map((q,i)=>{if(!q.b)return`<li class="no"><span class="nn">${i+1}</span><b>${q.n}</b><small>${wd?'шукаю…':'далі ніж 2 км'}</small></li>`;const[la,lo]=G.ll(q.b.p.x,q.b.p.y);return`<li><button data-i="${i}"><span class="nn">${i+1}</span><b>${q.n}</b><em>${walk(q.b.d)} хв</em><small>${esc(q.b.p.n)||'без назви на карті'}, ${dist(q.b.d)}</small></button><a href="https://www.google.com/maps/dir/?api=1&origin=${S.lat.toFixed(6)},${S.lng.toFixed(6)}&destination=${la.toFixed(6)},${lo.toFixed(6)}&travelmode=walking" target="_blank" rel="noopener" aria-label="Маршрут у Google Maps: ${q.n}">Маршрут</a></li>`}).join('');
  const ok=near.filter(q=>q.b&&walk(q.b.d)<=10).length,cnt=(f,r)=>new Set(G.pois.filter(p=>f(p)&&Math.hypot(p.x-x,p.y-y)<r).map(p=>p.n||p.x)).size,bus=cnt(CAT[7][1],500),tr=cnt(CAT[8][1],500);let hw=1e9;for(const r of G.roads)if(['motorway','trunk','primary'].includes(r.c)){const d=segDist(r.l,x,y)[0];if(d<hw)hw=d}
  $('nsum').innerHTML=wd&&!G.pois.length?'Збираю, що є поруч…':`<b>${ok} із ${CAT.length}</b> потрібних місць не далі ніж 10 хвилин пішки. Зупинок у радіусі 500 м: автобусних ${bus}${tr?`, трамвайних ${tr}`:''}. ${hw<3000?`До найближчої магістралі ${dist(hw)}.`:''}`;
  if(G.fail&&!wd)$('nsum').innerHTML+=' Частина карти не завантажилась, оновіть сторінку.';pins()}
const esc=t=>t.replace(/[<>&"]/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[c]));
let pm=[];function pins(sel=-1){if(!map||!map.ready)return;pm.forEach(m=>m.remove());pm=[];const F=[];near.forEach((q,i)=>{if(!q.b)return;const[la,lo]=G.ll(q.b.p.x,q.b.p.y),e=document.createElement('button');e.className='pin'+(i==sel?' on':'');e.textContent=i+1;e.setAttribute('aria-label',q.n);e.onclick=v=>{v.stopPropagation();pick(i,true)};pm.push(new maplibregl.Marker({element:e}).setLngLat([lo,la]).addTo(map));F.push({type:'Feature',properties:{on:i==sel?1:0},geometry:{type:'LineString',coordinates:[[S.lng,S.lat],[lo,la]]}})});map.getSource('ln')?.setData({type:'FeatureCollection',features:F})}
function pick(i,fromMap){const q=near[i];if(!q||!q.b||!map)return;pins(i);document.querySelectorAll('#nr button').forEach(b=>b.classList.toggle('on',+b.dataset.i==i));const[la,lo]=G.ll(q.b.p.x,q.b.p.y);map.fitBounds([[Math.min(lo,S.lng),Math.min(la,S.lat)],[Math.max(lo,S.lng),Math.max(la,S.lat)]],{padding:90,maxZoom:17,duration:calm?0:700});if(!fromMap&&innerWidth<820)$('map').scrollIntoView({behavior:calm?'auto':'smooth',block:'center'})}
$('nr').onclick=e=>{const b=e.target.closest('button');if(b)pick(+b.dataset.i)};
function glinks(){const q=`${S.lat.toFixed(6)},${S.lng.toFixed(6)}`;$('gm').href=`https://www.google.com/maps/@?api=1&map_action=map&center=${q}&zoom=18&basemap=satellite`;$('gs').href=`https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${q}&heading=${Math.round(S.az)}`}
function floors(){$('fl').textContent=S.floor;$('flh').textContent=S.bh?`За картою тут ${Math.max(1,Math.round(S.bh/3))} пов.`:''}
$('fm').onclick=()=>{S.floor=Math.max(1,S.floor-1);S.moved=1;floors();settle()};$('fp').onclick=()=>{S.floor=Math.min(30,S.floor+1);S.moved=1;floors();settle()};
let job=0;
async function put(lat,lng,snap=true){S.lat=lat;S.lng=lng;const id=++job;let far=true;if(G){const[x,y]=G.xy(lat,lng);far=Math.hypot(x,y)>600}
  const fin=()=>{if(snap){const[x,y]=G.xy(lat,lng),q=G.snap(x,y);if(q){[S.lat,S.lng]=G.ll(q.x,q.y);S.az=q.az;S.bh=q.b.h;const f=Math.max(1,Math.round(q.b.h/3));if(S.floor>f&&q.b.h>7)S.floor=f}else S.bh=0;snap=!q&&G.done<2}
    mkr&&mkr.setLngLat([S.lng,S.lat]);floors();glinks();settle();around()};
  if(!far){fin();return}
  const g=new Geo(lat,lng);G=g;hz=[null,null];view&&(view.built=0);await g.load(()=>{if(id!=job||G!=g)return;if(g.done==1||g.done==4||g.done==9){if(view){view.build(g);view.built=1}fin()}else around()})}
let mkr;function initMap(){if(map||!window.maplibregl)return;map=new maplibregl.Map({container:'map',style:'https://tiles.openfreemap.org/styles/positron',center:[S.lng,S.lat],zoom:16.2,minZoom:11,maxZoom:19,dragRotate:false,pitchWithRotate:false,touchPitch:false,cooperativeGestures:innerWidth<820,attributionControl:{compact:true},locale:{'CooperativeGesturesHandler.MobileHelpText':'Рухайте карту двома пальцями','CooperativeGesturesHandler.WindowsHelpText':'Ctrl + коліщатко, щоб наблизити','NavigationControl.ZoomIn':'Ближче','NavigationControl.ZoomOut':'Далі'}});map.touchZoomRotate.disableRotation();map.addControl(new maplibregl.NavigationControl({showCompass:false}),'top-right');
  mk=document.createElement('div');mk.className='mk';mk.innerHTML=`<svg viewBox="-100 -100 200 200"><circle class="mc" r="92"/><g class="mray"><path d="M0 -92L-7 -60L7 -60Z"/><circle cy="-92" r="8"/></g><g class="mrot"><path class="mv" d="M0 0L-52 -76A92 92 0 0 1 52 -76Z"/><rect class="mp" x="-29" y="0" width="58" height="50" rx="3"/><path class="mw" d="M-29 0H29"/><g class="mh"><circle cy="-84" r="22" fill="transparent"/><circle cy="-84" r="11"/></g></g></svg>`;
  mkr=new maplibregl.Marker({element:mk,draggable:true}).setLngLat([S.lng,S.lat]).addTo(map);mkr.on('dragend',()=>{const p=mkr.getLngLat();S.moved=1;put(p.lat,p.lng)});
  const h=mk.querySelector('.mh');let d=false;const a=e=>{const b=mk.getBoundingClientRect();return Math.atan2(e.clientX-b.x-b.width/2,-(e.clientY-b.y-b.height/2))/R};for(const n of['mousedown','touchstart'])h.addEventListener(n,e=>e.stopPropagation(),{passive:true});h.addEventListener('pointerdown',e=>{d=true;S.moved=1;h.setPointerCapture(e.pointerId);e.stopPropagation()});h.addEventListener('pointermove',e=>{if(d)turn(a(e),true)});for(const n of['pointerup','pointercancel'])h.addEventListener(n,()=>{if(d){d=false;glinks();settle()}});
  map.on('click',e=>{S.moved=1;put(e.lngLat.lat,e.lngLat.lng)});map.on('load',()=>{map.ready=true;for(const l of map.getStyle().layers)if(l.layout?.['text-field']&&l.type=='symbol'&&!/shield/.test(l.id))map.setLayoutProperty(l.id,'text-field',['coalesce',['get','name:uk'],['get','name']]);
    map.addSource('ln',{type:'geojson',data:{type:'FeatureCollection',features:[]}});map.addLayer({id:'ln',type:'line',source:'ln',paint:{'line-color':['case',['==',['get','on'],1],'#e8590c','#4a6785'],'line-width':['case',['==',['get','on'],1],4,1.2],'line-opacity':['case',['==',['get','on'],1],1,.55]}});pins()});facts();light()}
$('find').onsubmit=async e=>{e.preventDefault();const q=$('q').value.trim();if(!q)return;$('res').innerHTML='<p>Шукаю…</p>';try{const j=await(await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=12&lang=default&lat=${S.lat}&lon=${S.lng}&bbox=22.1,44.3,40.3,52.4`)).json();const nm=f=>{const p=f.properties;return[p.name,[p.street,p.housenumber].filter(Boolean).join(', '),p.city||p.county].filter(Boolean).filter((v,i,a)=>a.indexOf(v)==i).join(', ')},sn=new Set(),L=j.features.filter(f=>f.properties.countrycode=='UA'&&!sn.has(nm(f))&&sn.add(nm(f))).slice(0,5);$('res').innerHTML=L.length?L.map(f=>`<button type="button" data-c="${f.geometry.coordinates}">${esc(nm(f))}</button>`).join(''):'<p>Не знайшлося. Спробуйте місто й вулицю або просто натисніть будинок на карті.</p>'}catch(x){$('res').innerHTML='<p>Пошук не відповів. Натисніть будинок на карті.</p>'}};
$('res').onclick=e=>{const b=e.target.closest('button');if(!b)return;const[lo,la]=b.dataset.c.split(',').map(Number);$('res').innerHTML='';S.moved=1;map&&map.jumpTo({center:[lo,la],zoom:17});put(la,lo)};

/* ---------- вид із вікна: вантажиться, коли до нього доходять ---------- */
async function initView(){if(view===null){view=undefined;try{const{View}=await import('./view3d.js');view=new View($('v3'));view.season(S.D.m);if(G&&G.B.length){view.build(G);view.built=1}settle();$('v3w').classList.add('ok')}catch(e){console.error(e);$('v3w').classList.add('bad')}}}
$('vw').onclick=$('vo').onclick=e=>{const o=e.currentTarget.id=='vo';$('vw').setAttribute('aria-pressed',!o);$('vo').setAttribute('aria-pressed',o);view&&view.setMode(o?'out':'win');light();$('vh').textContent=o?'Тягніть, щоб обійти будинок. Квартира жовта.':'Тягніть, щоб роздивитись.'};
new IntersectionObserver(([e])=>{if(e.isIntersecting){initView();if(view){view.hold=false;view.ask()}}else if(view)view.hold=true},{rootMargin:'500px'}).observe($('v3w'));
new IntersectionObserver(([e],o)=>{if(e.isIntersecting){o.disconnect();initMap()}},{rootMargin:'600px'}).observe($('map'));

curve();cams();swatches();facts();floors();glinks();year();
if(S.shared||calm)light();else{const end=S.min;S.min=(dc.rise??420)-20;light();setTimeout(()=>go(end,3200),500)}
put(S.lat,S.lng,!S.shared);warm();
window.__app={S,get G(){return G},get view(){return view},get map(){return map},put,settle,light,go};
