// Спільний стан сторінки: коли, де, який бік і поверх, яка кімната, де горить світло. І сонячні розрахунки для двох вікон квартири.
import {sunAt,moonAt,toMs,kyivNow,dayCurve} from './sun.js';
export const $=i=>document.getElementById(i),A=(q,r=document)=>[...r.querySelectorAll(q)],R=Math.PI/180,now=kyivNow(),
  calm=matchMedia('(prefers-reduced-motion:reduce)').matches,small=innerWidth<820||matchMedia('(pointer:coarse)').matches;
export const esc=t=>String(t).replace(/[<>&"]/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[c])),norm=a=>(a%360+360)%360,cl=(x,a,b)=>Math.max(a,Math.min(b,x)),
  ang=(a,b)=>((a-b+540)%360+360)%360-180,                                  // на скільки a правіше за b, −180..180
  ss=(a,b,x)=>{x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x)},txt=(e,t)=>{if(e&&e.textContent!=t)e.textContent=t},phone=()=>innerWidth<=560,
  go=(e,block='start')=>e.scrollIntoView({behavior:calm?'auto':'smooth',block});
export const dist=m=>m<995?Math.max(10,Math.round(m/10)*10)+' м':(m/1000).toFixed(1).replace('.',',')+' км';
// «Наукова вулиця, 35» → «вул. Наукова, 35», так само, як на карті
const KD=[['вулиця','вул.'],['проспект','просп.'],['провулок','пров.'],['площа','пл.'],['бульвар','бульв.'],['набережна','наб.'],['проїзд','проїзд'],['узвіз','узвіз'],['шосе','шосе']];
export const adr=a=>{for(const[w,s]of KD){const m=new RegExp(`^(.*\\S)\\s+${w}(?=,|$)`,'i').exec(a);if(m)return s+' '+m[1]+a.slice(m[0].length);if(a.toLowerCase().startsWith(w+' '))return s+' '+a.slice(w.length+1)}return a};
export const ICO={x:'<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M3 3l12 12M15 3 3 15"/></svg>',box:'M12 3 3.5 7.5v9L12 21l8.5-4.5v-9zM3.5 7.5 12 12l8.5-4.5M12 12v9'};
export const ic=d=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;

// світло: lamp — загальний перемикач, rl — власне рішення для кімнати (null — слухати загальний), rv — скільки світить зараз; порядок шибок напису: вітальня, хол, спальня, санвузол
export const S={D:{y:now.y,m:now.m,d:now.d},min:840,to:840,lat:49.803428,lng:24.007602,az:239,floor:8,room:0,col:{},b:null,lamp:'auto',rl:[null,null,null,null],rv:[0,1,0,0],lv:0,win:1,lw:1,mode:small?'map':'out',sel:null};
{const h=new URLSearchParams(location.hash.slice(1)),n=(k,a,b)=>{const v=parseFloat(h.get(k));return v>=a&&v<=b?v:null},la=n('lat',44,53),lo=n('lng',22,41);
  if(la&&lo){S.lat=la;S.lng=lo;S.az=n('az',0,360)??S.az;S.floor=n('f',1,40)??S.floor;S.shared=h.get('f')&&h.get('az')?1:0}
  S.min=S.to=n('t',0,1439)??S.min;const d=/^(\d{4})-(\d\d?)-(\d\d?)$/.exec(h.get('d')||'');if(d)S.D={y:+d[1],m:+d[2],d:+d[3]};if(['on','off'].includes(h.get('l')))S.lamp=h.get('l');if(['map','out','win'].includes(h.get('v')))S.mode=h.get('v');S.want=S.floor}
export const link=()=>`lat=${S.lat.toFixed(6)}&lng=${S.lng.toFixed(6)}&az=${Math.round(S.az)}&f=${S.floor}&t=${Math.round(S.to)}&d=${S.D.y}-${S.D.m}-${S.D.d}${S.lamp=='auto'?'':'&l='+S.lamp}&v=${S.mode}`;

// кадри кімнат: ключ, вкладка, камера на плані (x,y) → куди дивиться, об'єктив, номер вікна, підпис, куди показує стрілка на плані, шибка напису
export const ROOMS=[['living','Вітальня',84,440,290,60,21,0,'Вітальня, вид на вікно',28,0],['tv','ТВ-зона',372,470,110,70,21,0,'Вітальня, стіна з телевізором',-33,0],['kitchen','Кухня',272,44,120,420,21,0,'Кухня і стіл',202,0],['bed','Спальня',474,346,640,110,18.5,1,'Спальня',35,2],['bath','Санвузол',424,632,655,440,17.5,null,'Санвузол',50,3]];
export const WIN=[{x0:65,x1:335,z0:.05,z1:2.38,room:[0,0,400,500]},{x0:500,x1:680,z0:.8,z1:2.38,room:[412,0,740,420]}];

// X — те, що міняється разом із місцем і чим користуються кілька модулів
export const X={G:null,hz:[null,null],opp:1e9,built:false,dc:dayCurve(S.D,S.lat,S.lng),force:2,cur:null,look(){},settle(){},save(){}};
export const poke=(n=2)=>{X.force=Math.max(X.force,n)};
export const sunNow=(D=S.D,m=S.min)=>sunAt(toMs(D,m),S.lat,S.lng),rel=a=>ang(a,S.az);
const over=(i,q)=>{const h=X.hz[i];if(!h)return q.alt;const a=norm(q.az),k=Math.floor(a)%360,t=a-Math.floor(a);return q.alt-(h.H[k]*(1-t)+h.H[(k+1)%360]*t)};
export const vis=(i,q)=>i===null||Math.cos(rel(q.az)*R)<.02?0:ss(-.5,.5,over(i,q));                              // яка частина диска не закрита будинками
export const inWin=(i,s)=>s.alt>.6&&Math.cos(rel(s.az)*R)>.06&&over(i,s)>0;                                        // чи світить сонце просто у вікно
export function spans(D,i){const o=[];let st=null;for(let m=180;m<=1380;m+=5){const v=inWin(i,sunNow(D,m));if(v&&st===null)st=m;if(!v&&st!==null){if(m-st>5)o.push([st,m]);st=null}}return o}
export const sum=o=>o.reduce((s,a)=>s+a[1]-a[0],0);
export const moonNow=i=>{const m=moonAt(toMs(S.D,S.min),S.lat,S.lng);return{rel:rel(m.az),az:m.az,alt:m.alt,ph:m.ph,hv:i===null?0:vis(i,m)}};
export const lampAuto=a=>1-ss(-6,-.3,a);
// скільки має світити в кімнаті p: своє рішення, потім загальний перемикач, інакше саме — ввечері всюди, у холі завжди (вікна нема), у санвузлі, коли туди зайшли
export const goal=(p,alt)=>S.rl[p]??(S.lamp=='on'?1:S.lamp=='off'?0:p==1||p==3&&S.room==4?1:lampAuto(alt));
