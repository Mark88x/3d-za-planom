/* remont-plan.js: квартира в об'ємі одним SVG, без three.js, тому малюється миттєво, поки тягнуть повзунок.
   Кімнати стоять двома рядами вздовж спільної стіни (вітальня й спальні далі від нас, кухня, хол і санвузол ближче), балкон зовні.
   Порядок малювання: далекий ряд зліва направо, потім ближній. Так ближчі стіни завжди лягають поверх дальших. */
const h=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const A=26*Math.PI/180,T=50*Math.PI/180,ca=Math.cos(A),sa=Math.sin(A),st=Math.sin(T),ct=Math.cos(T),WH=1.05,TH=.11;
export function place(rooms){const top=[],bot=[],out=[];rooms.forEach((r,i)=>{(r.t==='balcony'?out:['living','bed','kid'].includes(r.t)&&top.length<3?top:bot).push(i)});if(!top.length)top.push(...bot.splice(0,Math.ceil(bot.length/2)));
  const O=[],w=L=>L.reduce((s,i)=>s+rooms[i].a+TH,0),W=Math.max(w(top),w(bot)),deep=Math.max(...top.map(i=>rooms[i].b));let x=(W-w(top))/2;const y0=deep;
  for(const i of out){const r=rooms[i],a=Math.max(r.a,r.b),b=Math.min(r.a,r.b),t=rooms[top[0]];O.push({i,x:x+(out.indexOf(i))*(a+TH),y:y0-(t?.b||0)-b-TH,a,b})}
  for(const i of top){const r=rooms[i];O.push({i,x,y:y0-r.b,a:r.a,b:r.b});x+=r.a+TH}x=(W-w(bot))/2;for(const i of bot){const r=rooms[i];O.push({i,x,y:y0+TH,a:r.a,b:r.b});x+=r.a+TH}return O}
/* меблі-коробки: [x,y,ширина,глибина,висота,колір], лише якщо влазять; вони для вигляду й у рахунок не входять */
const FUR={living:(a,b)=>[a>2.6&&[.15,.15,Math.min(2.2,a*.55),.85,.42,'#8a9a80'],a>2.6&&[.15,.12,Math.min(2.2,a*.55),.2,.75,'#7d8d73'],a>3&&b>2.6&&[.8,1.4,.9,.55,.35,'#b98e5d'],b>3&&a>2.6&&[a-.5,b*.35,.4,1.4,.45,'#c9a679']],bed:(a,b)=>[a>2.3&&b>2.2&&[.35,.12,1.6,1.95,.42,'#efe7da'],a>2.3&&b>2.2&&[.35,.12,1.6,.14,.85,'#a98b66'],a>2.3&&b>2.2&&[.35,.95,1.6,1.12,.46,'#c98f6b'],a>3&&[a-.65,.12,.6,Math.min(1.8,b-.5),1,'#d8c3a2']],
  kid:(a,b)=>[b>2.2&&[.12,.12,.9,1.9,.42,'#e9dfcf'],b>2.2&&[.12,.8,.9,1.22,.46,'#7f9bb0'],a>2.2&&[a-.75,.12,.7,Math.min(1.2,b-.4),.7,'#d8c3a2']],kitchen:(a,b)=>[a>1.8&&[.1,.1,Math.min(3,a-.2),.58,.8,'#e6e1d6'],a>2.4&&b>2&&[a*.55,b-1.05,.85,.75,.7,'#b98e5d']],
  hall:(a,b)=>[a>1.6&&b>1.4&&[.1,.1,Math.min(1.3,a-.5),.5,1,'#d8c3a2']],bath:(a,b)=>[Math.max(a,b)>1.5&&(b>=1.7?[.08,.08,.7,1.6,.5,'#ffffff']:[.08,.08,Math.min(1.6,a-.2),.7,.5,'#ffffff']),a>1.6&&[a-.6,.08,.5,.45,.75,'#c9a679']],balcony:()=>[]};
const shade=(c,k)=>'#'+[1,3,5].map(i=>Math.round(parseInt(c.slice(i,i+2),16)*k).toString(16).padStart(2,'0')).join('');
export function iso(el,rooms,{sel=null,lab=true}={}){const O=place(rooms),w=el.clientWidth||360,hh=el.clientHeight||260;if(!O.length||hh<60){el.innerHTML='';return}
  const p=(x,y,z=0)=>[x*ca-y*sa,(x*sa+y*ca)*st-z*ct];let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const o of O)for(const [X,Y,Z] of [[o.x,o.y,WH],[o.x+o.a,o.y,WH],[o.x,o.y+o.b,0],[o.x+o.a,o.y+o.b,0],[o.x,o.y+o.b,WH]]){const [a,b]=p(X,Y,Z);x0=Math.min(x0,a);x1=Math.max(x1,a);y0=Math.min(y0,b);y1=Math.max(y1,b)}
  const k=Math.min((w-10)/(x1-x0),(hh-10)/(y1-y0),92),ox=(w-(x1-x0)*k)/2-x0*k,oy=(hh-(y1-y0)*k)/2-y0*k,P=(x,y,z)=>{const [a,b]=p(x,y,z);return (a*k+ox).toFixed(1)+' '+(b*k+oy).toFixed(1)},poly=(L,f,c='')=>`<path d="M${L.map(q=>P(...q)).join('L')}Z" fill="${f}"${c}/>`;
  const box=(x,y,a,b,z,f)=>poly([[x,y+b,0],[x+a,y+b,0],[x+a,y+b,z],[x,y+b,z]],shade(f,.86))+poly([[x+a,y,0],[x+a,y+b,0],[x+a,y+b,z],[x+a,y,z]],shade(f,.74))+poly([[x,y,z],[x+a,y,z],[x+a,y+b,z],[x,y+b,z]],f);
  let s='',L='';for(const o of O){const r=rooms[o.i],{x,y,a,b}=o,on=sel===o.i,tile=r.t==='bath'||r.t==='balcony',dim=sel!=null&&!on;let g=poly([[x-TH,y-TH,0],[x+a+TH,y-TH,0],[x+a+TH,y+b+TH,0],[x-TH,y+b+TH,0]],'#3a352e')+poly([[x,y,0],[x+a,y,0],[x+a,y+b,0],[x,y+b,0]],on?'#f3c56f':tile?'#d9dad5':'#dcc29a',' class="fl"');
    let d='';if(tile)for(let v=.6;v<Math.max(a,b);v+=.6){if(v<a)d+=`M${P(x+v,y,0)}L${P(x+v,y+b,0)}`;if(v<b)d+=`M${P(x,y+v,0)}L${P(x+a,y+v,0)}`}else for(let v=.3;v<b;v+=.3)d+=`M${P(x,y+v,0)}L${P(x+a,y+v,0)}`;g+=`<path d="${d}" stroke="#6b5637" stroke-opacity=".16" fill="none"/>`;
    const H=r.t==='balcony'?.5:WH;g+=box(x-TH,y-TH,a+TH*2,TH,H,'#f7f3ea')+box(x-TH,y,TH,b,H,'#f7f3ea');
    if(r.win.length&&a>1){const ww=Math.min(r.win[0][0],a-.5),m=x+(a-ww)/2;g+=poly([[m,y,.35],[m+ww,y,.35],[m+ww,y,H-.12],[m,y,H-.12]],'#bcd3dd')+`<path d="M${P(m+ww/2,y,.35)}L${P(m+ww/2,y,H-.12)}" stroke="#fff" stroke-width="1.5"/>`}
    for(const f of FUR[r.t]?.(a,b)||[])if(f&&f[0]+f[2]<=a&&f[1]+f[3]<=b)g+=box(x+f[0],y+f[1],f[2],f[3],f[4],f[5]);
    s+=`<g data-room="${o.i}" class="${on?'on':dim?'dim':''}" tabindex="0" role="button" aria-label="${h(r.n)}, ${(a*b).toFixed(1).replace('.',',')} м²">${g}</g>`;
    if(lab){const [cx,cy]=P(x+a/2,y+(r.t==='balcony'?0:b*.72),r.t==='balcony'?.45:0).split(' ').map(Number),pw=(a*ca)*k,n=r.n.length*8<pw+14?r.n:'',t=String(Math.round(a*b*10)/10).replace('.',',')+' м²';if(pw>44)L+=`<text x="${cx}" y="${cy}">${n?`<tspan x="${cx}">${h(n)}</tspan><tspan x="${cx}" dy="1.15em">${t}</tspan>`:t}</text>`}}
  el.innerHTML=`<svg viewBox="0 0 ${w} ${hh}" width="${w}" height="${hh}" role="group" aria-label="План квартири">${s}<g class="tx" aria-hidden="true">${L}</g></svg>`}
