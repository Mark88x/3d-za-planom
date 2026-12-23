// Положення сонця (формули NOAA/SunCalc). Азимут від півночі за годинниковою, градуси.
const R=Math.PI/180;
export function sunAt(ms,lat,lng){
  const d=ms/864e5-.5+2440588-2451545,M=R*(357.5291+.98560028*d);
  const L=M+R*(1.9148*Math.sin(M)+.02*Math.sin(2*M)+.0003*Math.sin(3*M))+R*102.9372+Math.PI,e=R*23.4397;
  const dec=Math.asin(Math.sin(e)*Math.sin(L)),ra=Math.atan2(Math.sin(L)*Math.cos(e),Math.cos(L));
  const H=R*(280.16+360.9856235*d)+lng*R-ra,p=lat*R;
  let alt=Math.asin(Math.sin(p)*Math.sin(dec)+Math.cos(p)*Math.cos(dec)*Math.cos(H))/R;
  const az=(Math.atan2(Math.sin(H),Math.cos(H)*Math.sin(p)-Math.tan(dec)*Math.cos(p))/R+540)%360;
  if(alt>-4.5){const k=Math.min(1,(alt+4.5)/2.5);alt+=k*k*(3-2*k)*.0167/Math.tan((alt+10.3/(alt+5.11))*R)}   // заломлення біля горизонту, вмикається плавно
  return{az,alt};
}
// Місяць (формули SunCalc): азимут, висота й освітлена частка диска. Потрібен, щоб уночі без ламп світло у вікні було справжнє.
export function moonAt(ms,lat,lng){
  const d=ms/864e5-.5+2440588-2451545,e=R*23.4397,L=R*(218.316+13.176396*d),M=R*(134.963+13.064993*d),F=R*(93.272+13.229350*d),l=L+R*6.289*Math.sin(M),b=R*5.128*Math.sin(F),dt=385001-20905*Math.cos(M);
  const ra=Math.atan2(Math.sin(l)*Math.cos(e)-Math.tan(b)*Math.sin(e),Math.cos(l)),dec=Math.asin(Math.sin(b)*Math.cos(e)+Math.cos(b)*Math.sin(e)*Math.sin(l)),H=R*(280.16+360.9856235*d)+lng*R-ra,p=lat*R;
  const alt=Math.asin(Math.sin(p)*Math.sin(dec)+Math.cos(p)*Math.cos(dec)*Math.cos(H))/R,az=(Math.atan2(Math.sin(H),Math.cos(H)*Math.sin(p)-Math.tan(dec)*Math.cos(p))/R+540)%360;
  const m=R*(357.5291+.98560028*d),s=m+R*(1.9148*Math.sin(m)+.02*Math.sin(2*m))+R*102.9372+Math.PI,sd=Math.asin(Math.sin(e)*Math.sin(s)),sr=Math.atan2(Math.sin(s)*Math.cos(e),Math.cos(s)),q=Math.acos(Math.sin(sd)*Math.sin(dec)+Math.cos(sd)*Math.cos(dec)*Math.cos(sr-ra)),D=149598000,i=Math.atan2(D*Math.sin(q),dt-D*Math.cos(q));
  return{az,alt,ph:(1+Math.cos(i))/2};
}
const F=new Intl.DateTimeFormat('en-US',{timeZone:'Europe/Kyiv',hourCycle:'h23',year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric'});
const parts=ms=>Object.fromEntries(F.formatToParts(ms).map(p=>[p.type,+p.value]));
const offs=ms=>{const p=parts(ms);return Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute)-Math.floor(ms/6e4)*6e4};
export const kyivNow=()=>{const p=parts(Date.now());return{y:p.year,m:p.month,d:p.day,min:p.hour*60+p.minute}};
const cache={};
export function toMs(D,min){const k=D.y+'-'+D.m+'-'+D.d,b=Date.UTC(D.y,D.m-1,D.d);const o=cache[k]??=offs(b+36e5*9);return b-o+min*6e4}
export function dayCurve(D,lat,lng){                                    // висота кожні 10 хв + схід, захід, полудень
  const c=[];let rise=null,set=null,noon=0,best=-99;
  for(let m=0;m<=1440;m+=10)c.push(sunAt(toMs(D,m),lat,lng));
  let prev=sunAt(toMs(D,0),lat,lng).alt;
  for(let m=2;m<=1440;m+=2){const a=sunAt(toMs(D,m),lat,lng).alt;if(prev<=-.27&&a>-.27&&rise===null)rise=m;if(prev>-.27&&a<=-.27)set=m;if(a>best){best=a;noon=m}prev=a}
  return{c,rise,set,noon,top:best};
}
const N8=['північ','північний схід','схід','південний схід','південь','південний захід','захід','північний захід'],IN=['півночі','північному сході','сході','південному сході','півдні','південному заході','заході','північному заході'];
export const side=a=>N8[Math.round(((a%360)+360)%360/45)%8],sideIn=a=>IN[Math.round(((a%360)+360)%360/45)%8];
export const hm=m=>{m=Math.round(m);return Math.floor(m/60)%24+':'+String(m%60).padStart(2,'0')};
export const dur=m=>{m=Math.round(m/5)*5;const h=Math.floor(m/60),r=m%60;return h?h+' год'+(r?' '+r+' хв':''):r+' хв'};
