// Кадр кімнати: вкладки, точки на предметах, підказка під курсором, картка предмета з виноскою, кольори, збереження кадру.
// Які предмети де видно, знає room.js (карта номерів), розміри й матеріали — i/objects.json, ціни — kosht.js.
import {S,X,$,A,R,ROOMS,calm,small,cl,esc,txt,phone,go,poke,sunNow,vis,ICO,ic,goal} from './state.js';
import {hm} from './sun.js';
import {lead,plan,sign} from '../brand/brand.js';

const PAL={r:['Диван',[['Льон','','#d3cab9'],['Шавлія','#8a9a80'],['Глина','#b4714f'],['Синій','#4d6380'],['Графіт','#5a5a5c']]],g:['Стіни',[['Теплі білі','','#e8e4dc'],['Шавлія','#c3cdb9'],['Рожева глина','#dcb9a6'],['Блакитні','#bccbd6'],['Сірі','#b9b9b6']]],l:['Фасади',[['Кашемір','','#c6bdae'],['Білі','#eeece6'],['Зелені','#5f7566'],['Сині','#4a5f78'],['Чорні','#3d3c3b']]],b:['Стіна за ліжком',[['Олива','','#84857a'],['Глина','#a4694d'],['Синя','#48607a'],['Світла','#cfc6b6'],['Графіт','#4f5052']]]};
const HAS={living:['r','g','l'],tv:['g','l'],kitchen:['l','g'],bed:['b','g','l'],bath:[]};
// на що поставити точки: найцікавіше в кожному кадрі
const DOT={living:[1,14,4,7,8,6],tv:[11,9,10,33,14],kitchen:[20,26,23,34,32,48],bed:[60,61,64,72,78],bath:[101,99,98,97,90,93]};
const nb=t=>esc(t).replace(/(\d) (?=(?:см|мм|м|шт|м²)(?![а-яіїє]))/g,'$1\u00a0').replace(/ × /g,'\u00a0× ');
let Q,K,o_,LD,sel=null,hot=null,fade=null;
const key=()=>ROOMS[S.room][0],pane=()=>ROOMS[S.room][10],lit=()=>S.rv[pane()]>.5;

export function initFrame(o){o_=o;Q=o.Q;K=o.K;LD=lead($('cvw'));LD.show(false);
  $('tabs').innerHTML=ROOMS.map((c,i)=>`<button data-i="${i}">${c[1]}</button>`).join('')+`<button class="to" data-go="detali">${ic(ICO.box)}3D збоку</button>`;
  $('tabs').onclick=e=>{const b=e.target.closest('button');if(b)b.dataset.go?go($('detali')):room(+b.dataset.i)};
  document.addEventListener('click',e=>{const b=e.target.closest('[data-k][data-h]');if(b)paint(b.dataset.k,b.dataset.h)});
  const c=$('cv');
  c.addEventListener('pointermove',e=>{if(e.pointerType=='touch'||!Q)return;const p=at(e);hover(Q.at(key(),p.u,p.v),p.x,p.y)});c.addEventListener('pointerleave',()=>hover(null));
  c.addEventListener('click',e=>{if(!Q)return;const p=at(e),k=Q.at(key(),p.u,p.v);k?act(k):close()});
  $('dots').addEventListener('click',e=>{const b=e.target.closest('button');if(b)act(Q.obj[b.dataset.o])});
  $('dots').addEventListener('pointerover',e=>{const b=e.target.closest('button');if(b&&e.pointerType!='touch')hover(Q.obj[b.dataset.o],b.offsetLeft+22,b.offsetTop+22)});$('dots').addEventListener('pointerout',()=>hover(null));
  addEventListener('keydown',e=>{if(e.key=='Escape')close()});
  // на телефоні картка лежить знизу екрана: погортали далі від кадру — вона йде сама
  new IntersectionObserver(([e])=>{if(!e.isIntersecting)close()}).observe($('cvw'));
  $('ksv').onclick=save;$('kfs').onclick=()=>document.fullscreenElement?document.exitFullscreen():$('cvw').requestFullscreen?.();if(!$('cvw').requestFullscreen)$('kfs').hidden=true;
  document.addEventListener('fullscreenchange',()=>setTimeout(()=>{resize();poke(4)},60))}

/* ---------- кімната ---------- */
export async function room(i){const f=S.room!=i,n=ROOMS[i];S.room=i;A('#tabs [data-i]').forEach((b,j)=>b.setAttribute('aria-pressed',j==i));A('#dial .cam').forEach((g,j)=>g.classList.toggle('on',j==i));txt($('rn'),n[8]);document.querySelector('.cap .bk-view').style.setProperty('--az',n[9]+'deg');
  close();hover(null);swatches();dots();X.look();$('cv').setAttribute('aria-label',n[8]);if(!Q)return;
  if(f&&$('cv').width>300){const c=document.createElement('canvas');c.width=$('cv').width;c.height=$('cv').height;c.getContext('2d').drawImage($('cv'),0,0);fade={c,a:1}}
  try{await Promise.all([Q.load(n[0]),Q.idmap(n[0]),Q.objs]);if(S.room==i)dots();poke()}catch(e){console.error(e)}}
// м'який перехід зі старого кадру; true — ще триває
export function blend(e,g){if(!fade)return false;fade.a-=.09;if(fade.a<=0){fade=null;return false}const w=e.width,h=e.height,k=Math.max(w/fade.c.width,h/fade.c.height),a=fade.c.width*k,b=fade.c.height*k;g.globalAlpha=fade.a;g.drawImage(fade.c,(w-a)/2,(h-b)/2,a,b);g.globalAlpha=1;return true}
export const fading=()=>!!fade;

/* ---------- кольори ---------- */
const sw=(k,bare)=>`<div class="sg" role="group" aria-label="${PAL[k][0]}"><span>${bare?'Колір':PAL[k][0]}</span><div>${PAL[k][1].map(([n,h,b])=>`<button data-k="${k}" data-h="${h}" aria-pressed="${(S.col[k]||'')==h}" aria-label="${PAL[k][0]}: ${n}" title="${n}" style="--c:${h||b}"></button>`).join('')}</div></div>`;
function swatches(){$('sw').innerHTML=HAS[key()].map(k=>sw(k)).join('')}
function paint(k,h){S.col[k]=h;A(`[data-k="${k}"][data-h]`).forEach(x=>x.setAttribute('aria-pressed',x.dataset.h==h));K?.color?.(S.col);poke()}

/* ---------- предмети: де вони на полотні (object-fit: cover або contain на весь екран, точка 50% 62%) ---------- */
const box=()=>{const c=$('cv'),w=c.clientWidth,h=c.clientHeight,k=(document.fullscreenElement==$('cvw')?Math.min:Math.max)(w/1000,h/700);return{w,h,k,ox:(w-1000*k)*.5,oy:(h-700*k)*.62}};
const at=e=>{const b=$('cv').getBoundingClientRect(),f=box(),x=e.clientX-b.x,y=e.clientY-b.y;return{u:(x-f.ox)/f.k/1000,v:(y-f.oy)/f.k/700,x,y}},px=(u,v)=>{const f=box();return[f.ox+u*1000*f.k,f.oy+v*700*f.k]};
export function resize(){dots();if(sel)card(sel)}
function dots(){const e=$('dots'),n=key(),f=box();if(!Q?.ids[n]?.v||!Object.keys(Q.obj).length){e.innerHTML='';return}
  e.innerHTML=DOT[n].map(id=>{const o=Q.obj[id],p=o&&Q.spot(n,id);if(!p||p[2]<.0008)return'';const[x,y]=px(p[0],p[1]);return x<26||y<26||x>f.w-26||y>f.h-26||x>f.w-128&&y>f.h-78||x<170&&y>f.h-54?'':`<button data-o="${id}" class="${sel&&sel.id==id?'on':''}" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px" aria-label="${esc(o.n)}, ${esc(o.size)}"></button>`}).join('')}
function hover(o,x,y){const e=$('otip');if(Q&&Q.point(key(),o?.id))poke(1);$('cv').classList.toggle('hot',!!o);if(!o||sel&&sel.id==o.id){e.hidden=true;return}e.hidden=false;const w=$('cvw').clientWidth;e.classList.toggle('l',x>w-300);e.style.left=x+'px';e.style.top=Math.max(76,y)+'px';
  const g=o.act?.startsWith('go:'),t=`<span><b>${g?DOOR[o.act]:esc(o.n)}</b><em>${o.act=='lamp'?(lit()?'вимкнути':'увімкнути'):g?'':esc(o.size)}</em></span>`;if(e._h!=t){e._h=t;e.innerHTML=t}}
const DOOR={'go:bed':'Зайти у спальню','go:bath':'Зайти у санвузол','go:kitchen':'Зайти на кухню'},TO={'go:bed':3,'go:bath':4,'go:kitchen':2};

// натиск: двері ведуть у сусідню кімнату, лампа вмикає й вимикає світло, решта показує картку
function act(o){if(!o)return;hover(null);if(TO[o.act]!==undefined)return room(TO[o.act]);if(o.act=='lamp')o_.light(pane(),!lit());card(o)}
// план малюємо, коли текст розміру описує той самий прямокутник, і підписуємо його числами з тексту (набори й пари меблів ідуть без плану)
function dims(o){const B=o.bb,w=B[3]-B[0],d=B[4]-B[1],n=v=>+v.replace(',','.'),r=/^діаметр (\d+(?:,\d+)?)/.exec(o.size),m=/^(\d+(?:,\d+)?) × (\d+(?:,\d+)?)/.exec(o.size),eq=(a,b)=>Math.abs(a-b)<1.7;if(['wall','ceil','floor'].includes(o.g)||B[5]-B[2]>150)return null;
  if(r)return eq(w,n(r[1]))&&eq(d,n(r[1]))?[n(r[1]),n(r[1]),{r:200,maxH:104}]:null;if(!m)return null;const a=n(m[1]),b=n(m[2]);return eq(w,a)&&eq(d,b)?[a,b,{bb:B,maxH:120}]:eq(w,b)&&eq(d,a)?[b,a,{bb:B,maxH:120}]:null}
export function close(){if(!sel)return;sel=null;$('obj').hidden=true;LD.show(false);dots()}
async function card(o){sel=o;const c=$('obj'),n=key(),p=Q.spot(n,o.id)||[.5,.5],[x,y]=px(p[0],p[1]),w=$('cvw').clientWidth,pl=innerHeight<700||$('cvw').clientHeight<470?null:dims(o);c.classList.toggle('l',x>w*.52);
  const has=(o.parts||[]).length>1||o.layers;
  c.innerHTML=`<div class="hd2"><h3>${esc(o.n)}</h3><button class="x" aria-label="Закрити">${ICO.x}</button></div>${pl?plan(...pl):''}<dl><div><dt>Розмір</dt><dd>${nb(o.size)}</dd></div>${o.mat?`<div><dt>Матеріал</dt><dd>${esc(o.mat)}</dd></div>`:''}${o.q>1&&o.u=='шт'?`<div><dt>Кількість</dt><dd>${o.q} шт</dd></div>`:''}<div class="pr" hidden><dt>Орієнтовно</dt><dd></dd></div></dl>${PAL[o.act]?sw(o.act,1):''}<div class="act">${o.act=='lamp'?`<button data-a="lamp">${goal(pane(),sunNow().alt)>.5?'Вимкнути світло':'Увімкнути світло'}</button>`:o.act=='window'?'<button data-a="window">Подивитись у вікно</button>':''}<button data-a="ex">${has?'Розкласти на частини':'Показати в кошторисі'}</button></div>`;
  c.hidden=false;dots();const b=c.getBoundingClientRect(),q=$('cvw').getBoundingClientRect();LD.show(!phone());LD.set(x,y,b.x-q.x,b.y-q.y+34,b.width);
  c.querySelector('.x').onclick=close;c.querySelector('.act').onclick=e=>{const a=e.target.closest('button')?.dataset.a;if(a=='lamp'){o_.light(pane(),!lit());card(o)}if(a=='window'){close();o_.window()}if(a=='ex'){close();o_.explode(o)}};
  try{const v=await K?.price?.(o.id),e=c.querySelector('.pr');if(v&&sel==o&&e){e.lastChild.textContent=v+' грн';e.hidden=false;const b=c.getBoundingClientRect(),q=$('cvw').getBoundingClientRect();LD.set(x,y,b.x-q.x,b.y-q.y+34,b.width)}}catch(e){}}

/* ---------- зберегти кадр як фото ---------- */
function save(){const e=$('cv');if(!e.width)return;const c=document.createElement('canvas');c.width=e.width;c.height=e.height;const g=c.getContext('2d');g.drawImage(e,0,0);sign(g,c.width,c.height);c.toBlob(b=>{if(!b)return;const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=`mark88x_${['vitalnia','tv-zona','kukhnia','spalnia','sanvuzol'][S.room]}_${hm(S.min).replace(':','-')}.jpg`;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000)},'image/jpeg',.93)}
