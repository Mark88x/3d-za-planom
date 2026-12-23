// Рельєф: справжні висоти землі (AWS Terrain Tiles: EU-DEM і SRTM) навколо квартири. Одна сітка 12,5 м на все: процесор питає h(x,y), а вершинні шейдери читають ту саму сітку з текстури,
// тому дорога, машина, ліхтар і мітка лежать на одному схилі. Дані дрібніші за 30 м не бувають і ловлять дахи й дерева, тож на рівному згладжуємо сильно, а справжні схили лишаємо.
// Якщо плитка не відкрилась, усі висоти нульові й район просто плаский. Решту модулів світу про це не питають: зсув по висоті додано в спільні шматки шейдерів three.
import * as T from 'three';
const {min,max,abs,floor,ceil,round,hypot,sqrt,PI}=Math,E=40075016.686,N=513,C=12.5,X0=-3200,FN=193,FC=150,FX=-14400;
const SRC='https://s3.amazonaws.com/elevation-tiles-prod/terrarium/';
const F=new Float32Array(N*N*4),FAR=new Float32Array(FN*FN),K=new Float32Array([X0,X0,1/C,N-1]);
const tex=new T.DataTexture(F,N,N,T.RGBAFormat,T.FloatType);tex.minFilter=tex.magFilter=T.NearestFilter;tex.generateMipmaps=false;tex.needsUpdate=true;tex.isTexture=false;   // інакше three зробив би окрему копію для кожного матеріалу
export const U={rlT:{value:tex},rlK:{value:K}};
/* ---------- спільне для шейдерів: rl(xz) висота, rl4 ще й нахил, rlB підсуває пласке на землі трохи до ока, щоб його не розрізала сітка глибини, а пагорб попереду таки закривав ---------- */
export const GL=`uniform highp sampler2D rlT;uniform highp vec4 rlK;
vec4 rl4(vec2 p){vec2 q=clamp((p-rlK.xy)*rlK.z,vec2(0.),vec2(rlK.w)),i0=min(floor(q),vec2(rlK.w-1.)),f=q-i0;ivec2 i=ivec2(i0);return mix(mix(texelFetch(rlT,i,0),texelFetch(rlT,i+ivec2(1,0),0),f.x),mix(texelFetch(rlT,i+ivec2(0,1),0),texelFetch(rlT,i+ivec2(1,1),0),f.x),f.y);}
float rl(vec2 p){return rl4(p).x;}
vec3 rlN(vec2 p){vec4 h=rl4(p);return normalize(vec3(-h.y,1.,-h.z));}`;
export const GB=`vec4 rlB(vec4 m){vec4 p=projectionMatrix*m;float d=max(length(m.xyz),.1),k=1.-min((1.+.007*d)/d,.3);p.z=(projectionMatrix*vec4(m.xyz*k,1.)).z/k;return p;}`;
{const S=T.ShaderChunk,put=(k,a,b)=>{if(!S[k].includes(a))console.warn('рельєф: шейдер',k);S[k]=S[k].replace(a,b)};for(const k in T.ShaderLib)if(T.ShaderLib[k].uniforms)Object.assign(T.ShaderLib[k].uniforms,U);
S.clipping_planes_pars_vertex+=`\n#ifndef NO_RL\n${GL}\n#endif\n${GB}\n`;
put('project_vertex','mvPosition = modelViewMatrix * mvPosition;',`#ifndef NO_RL\nmvPosition=modelMatrix*mvPosition;mvPosition.y+=rl(mvPosition.xz);mvPosition=viewMatrix*mvPosition;\n#else\nmvPosition=modelViewMatrix*mvPosition;\n#endif`);
put('worldpos_vertex','worldPosition = modelMatrix * worldPosition;','worldPosition = modelMatrix * worldPosition;\n#ifndef NO_RL\nworldPosition.y+=rl(worldPosition.xz);\n#endif')}

/* ---------- плитка: розкриваємо PNG самі, бо полотно в деяких браузерах навмисно псує числа ---------- */
const mem=new Map();
async function png(url){const r=await fetch(url);if(!r.ok)throw Error(r.status);const b=new Uint8Array(await r.arrayBuffer()),v=new DataView(b.buffer);let o=8,w=0,h=0,ch=3;const L=[];
  while(o<b.length){const n=v.getUint32(o),t=String.fromCharCode(...b.subarray(o+4,o+8));if(t=='IHDR'){w=v.getUint32(o+8);h=v.getUint32(o+12);const c=b[o+17];if(b[o+16]!=8||c!=2&&c!=6||b[o+20])throw Error('png');ch=c==6?4:3}else if(t=='IDAT')L.push(b.subarray(o+8,o+8+n));o+=n+12}
  const D=new Uint8Array(await new Response(new Blob(L).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()),W=w*ch,q=new Uint8Array(W*h),H=new Float32Array(w*h);
  for(let y=0,p=0;y<h;y++){const f=D[p++],k=y*W;for(let x=0;x<W;x++){const a=x>=ch?q[k+x-ch]:0,u=y?q[k+x-W]:0,c=x>=ch&&y?q[k+x-W-ch]:0;let e=0;if(f==1)e=a;else if(f==2)e=u;else if(f==3)e=a+u>>1;else if(f==4){const z=a+u-c,i=abs(z-a),j=abs(z-u),l=abs(z-c);e=i<=j&&i<=l?a:j<=l?u:c}q[k+x]=D[p++]+e}}
  for(let i=0,j=0;i<H.length;i++,j+=ch)H[i]=q[j]*256+q[j+1]+q[j+2]/256-32768;return{w,h,H}}
const tile=(z,x,y)=>{const k=z+'/'+x+'/'+y;let p=mem.get(k);if(!p){p=png(SRC+k+'.png');mem.set(k,p);p.catch(()=>mem.delete(k));if(mem.size>40)mem.delete(mem.keys().next().value)}return p};
// усі плитки z довкола (wx,wy) на R частку світу → функція висоти від частки світу; сусідні пікселі — рівний хід
async function area(z,wx,wy,R){const n=2**z,x0=floor((wx-R)*n-.01),x1=floor((wx+R)*n+.01),y0=floor((wy-R)*n-.01),y1=floor((wy+R)*n+.01),J=[];for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)J.push(tile(z,x,y));const L=await Promise.all(J),w=256*(x1-x0+1),h=256*(y1-y0+1),A=new Float32Array(w*h);
  L.forEach((t,i)=>{const X=i%(x1-x0+1)*256,Y=floor(i/(x1-x0+1))*256;for(let j=0;j<256;j++)A.set(t.H.subarray(j*256,j*256+256),(Y+j)*w+X)});
  return(u,v)=>{const p=max(0,min(w-1.001,(u*n-x0)*256-.5)),q=max(0,min(h-1.001,(v*n-y0)*256-.5)),i=floor(p),j=floor(q),f=p-i,g=q-j,o=j*w+i;return(A[o]*(1-f)+A[o+1]*f)*(1-g)+(A[o+w]*(1-f)+A[o+w+1]*f)*g}}
const wait=()=>new Promise(r=>setTimeout(r));
function blur(A,n,r,t){const B=new Float32Array(n*n),k=1/(2*r+1);for(let q=0;q<t;q++){for(const[S,D]of[[A,B],[B,A]])for(let j=0;j<n;j++){const o=j*n;let s=0;for(let i=-r;i<=r;i++)s+=S[o+max(0,i)];for(let i=0;i<n;i++){D[i*n+j]=s*k;s+=S[o+min(n-1,i+r+1)]-S[o+max(0,i-r)]}}}return A}   // рядок пишеться стовпцем: два проходи вертають усе на місце
const ss=(a,b,x)=>{x=max(0,min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
/* ---------- завантажити висоти місця. Нічого не міняє: ставить їх на місце use(), коли готовий і новий район ---------- */
export async function fetchRelief(lat,lng,ms=9000){
  const a=lat*PI/180,wx=(lng+180)/360,wy=(1-Math.asinh(Math.tan(a))/PI)/2,W=E*Math.cos(a);
  try{const[f,g]=await Promise.race([Promise.all([area(12,wx,wy,3300/W),area(10,wx,wy,14600/W).catch(()=>null)]),new Promise((_,no)=>setTimeout(()=>no(Error('довго')),ms))]);
    const A=new Float32Array(N*N),n2=FN*FN,G=g?new Float32Array(n2):null;for(let j=0;j<N;j++){for(let i=0;i<N;i++)A[j*N+i]=f(wx+(X0+i*C)/W,wy+(X0+j*C)/W);if(j%128==127)await wait()}
    if(G){for(let j=0;j<FN;j++)for(let i=0;i<FN;i++)G[j*FN+i]=g(wx+(FX+i*FC)/W,wy+(FX+j*FC)/W);blur(G,FN,1,1)}await wait();
    const S=blur(A.slice(),N,3,3);await wait();const B=blur(A.slice(),N,7,3);await wait();
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){const o=j*N+i,x=B[j*N+min(N-1,i+2)]-B[j*N+max(0,i-2)],y=B[min(N-1,j+2)*N+i]-B[max(0,j-2)*N+i],k=ss(.045,.13,hypot(x,y)/(4*C));A[o]=B[o]+(S[o]-B[o])*k}
    blur(A,N,1,1);return{A,G}}catch(e){console.warn('Висоти не завантажились, район буде плаский:',e.message||e);return null}}
let BS=new WeakMap(),lo=0,hi=0;export let on=false;
/* поставити висоти під район G: вода рівна, нуль висоти — у точці (0,0) */
export function use(R,G){BS=new WeakMap();on=!!R;ms=null;if(!R){F.fill(0);FAR.fill(0);lo=hi=0;for(let i=0;i<N*N;i++)F[i*4]=0;tex.needsUpdate=true;return}
  const A=R.A.slice(),z=A[256*N+256];for(let i=0;i<A.length;i++)A[i]-=z;for(let i=0;i<FAR.length;i++)FAR[i]=R.G?R.G[i]-z:0;
  /* край детальної сітки плавно переходить у грубу */
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const e=max(abs(i-256),abs(j-256))*C;if(e>2500)A[j*N+i]+=((R.G?far(X0+i*C,-(X0+j*C)):0)-A[j*N+i])*ss(2500,3150,e)}
  if(G){lakes(A,G);pads(A,G)}lo=1e9;hi=-1e9;for(let j=0;j<N;j++)for(let i=0;i<N;i++){const o=j*N+i,v=A[o];F[o*4]=v;F[o*4+1]=(A[j*N+min(N-1,i+1)]-A[j*N+max(0,i-1)])/(2*C);F[o*4+2]=(A[min(N-1,j+1)*N+i]-A[max(0,j-1)*N+i])/(2*C);if(v<lo)lo=v;if(v>hi)hi=v}tex.needsUpdate=true}
/* вода: кожна водойма на одному рівні разом із берегом 15 м, далі 45 м плавного переходу. Плитки ріжуть озера навпіл, тож частини, що торкаються, зводяться в одну. Річку, що справді спадає, не чіпаємо */
function lakes(A,G){const W=[];for(const a of G.areas)if(a.k=='water'){const r=a.r[0];let b=[1e9,1e9,-1e9,-1e9];for(const p of r)b=[min(b[0],p[0]),min(b[1],p[1]),max(b[2],p[0]),max(b[3],p[1])];if(b[2]<-2400||b[0]>2400||b[3]<-2400||b[1]>2400)continue;W.push({r:a.r,b,g:W.length})}
  const top=i=>{while(W[i].g!=i)i=W[i].g;return i};for(let i=0;i<W.length;i++)for(let j=0;j<i;j++){const p=W[i],q=W[j];if(p.b[0]>q.b[2]+3||p.b[2]<q.b[0]-3||p.b[1]>q.b[3]+3||p.b[3]<q.b[1]-3||top(i)==top(j))continue;if(p.r[0].some(a=>q.r[0].some(b=>abs(a[0]-b[0])<2.5&&abs(a[1]-b[1])<2.5)))W[top(i)].g=top(j)}
  const M=new Map();W.forEach((w,i)=>{const k=top(i);(M.get(k)||M.set(k,[]).get(k)).push(w)});const at=(x,y)=>A[max(0,min(N-1,round((-y-X0)/C)))*N+max(0,min(N-1,round((x-X0)/C)))];
  for(const L of M.values()){const V=[],I=[];for(const w of L){const m=60,i0=max(0,floor((w.b[0]-m-X0)/C)),i1=min(N-1,ceil((w.b[2]+m-X0)/C)),j0=max(0,floor((-w.b[3]-m-X0)/C)),j1=min(N-1,ceil((-w.b[1]+m-X0)/C)),ne=w.r.reduce((s,r)=>s+r.length,0),big=(i1-i0)*(j1-j0)*ne>6e6;
      for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const x=X0+i*C,y=-(X0+j*C);let c=false,d=1e9;for(const r of w.r)for(let a=0,b=r.length-1;a<r.length;b=a++){const p=r[a],q=r[b];if((p[1]>y)!=(q[1]>y)&&x<(q[0]-p[0])*(y-p[1])/(q[1]-p[1])+p[0])c=!c;if(!big){const u=q[0]-p[0],v=q[1]-p[1],t=max(0,min(1,((x-p[0])*u+(y-p[1])*v)/(u*u+v*v||1)));d=min(d,(p[0]+u*t-x)**2+(p[1]+v*t-y)**2)}}
        if(c)V.push(A[j*N+i]);const k=c?1:big?0:1-ss(15,60,sqrt(d));if(k>0)I.push(j*N+i,k)}
      if(V.length<3)for(const p of w.r[0])V.push(at(p[0],p[1]))}
    V.sort((a,b)=>a-b);if(!V.length||V[floor(V.length*.9)]-V[floor(V.length*.1)]>6)continue;const z=V[floor(V.length*.3)],m=new Map();for(let i=0;i<I.length;i+=2)m.set(I[i],max(m.get(I[i])||0,I[i+1]));for(const[o,k]of m)A[o]+=(z-A[o])*k}}

/* майданчики: насправді будинок стоїть на вирівняній ділянці, а дані її згладили в суцільний схил. Підтягуємо землю під будинком і довкола до його середнього рівня, не більше ніж на 2,5 м */
function pads(A,G){const n=N*N,S=new Float32Array(n),Q=new Float32Array(n),M=new Float32Array(n);for(const b of G.B){if(b.m>0||b.k=='shed'||!b.r?.[0])continue;const r=b.r[0],B=b.bb;if(B[2]<-2350||B[0]>2350||B[3]<-2350||B[1]>2350||(B[2]-B[0])*(B[3]-B[1])<40)continue;
    let z=0,c=0;for(let i=0;i<r.length;i++){const p=r[i],q=r[(i+1)%r.length],k=max(1,ceil(hypot(q[0]-p[0],q[1]-p[1])/12));for(let j=0;j<k;j++){const u=(p[0]+(q[0]-p[0])*j/k-X0)/C,v=(-p[1]-(q[1]-p[1])*j/k-X0)/C,i0=floor(u),j0=floor(v),f=u-i0,g=v-j0,o=j0*N+i0;z+=(A[o]*(1-f)+A[o+1]*f)*(1-g)+(A[o+N]*(1-f)+A[o+N+1]*f)*g;c++}}z/=c;
    const m=26;for(let j=ceil((-B[3]-m-X0)/C),j1=floor((-B[1]+m-X0)/C);j<=j1;j++)for(let i=ceil((B[0]-m-X0)/C),i1=floor((B[2]+m-X0)/C);i<=i1;i++){const x=X0+i*C,y=-(X0+j*C);let d=1e9,ins=false;for(let a=0,e=r.length-1;a<r.length;e=a++){const p=r[a],q=r[e];if((p[1]>y)!=(q[1]>y)&&x<(q[0]-p[0])*(y-p[1])/(q[1]-p[1])+p[0])ins=!ins;const u=q[0]-p[0],v=q[1]-p[1],t=max(0,min(1,((x-p[0])*u+(y-p[1])*v)/(u*u+v*v||1)));d=min(d,(p[0]+u*t-x)**2+(p[1]+v*t-y)**2)}
      const w=ins?1:1-ss(5,m,sqrt(d));if(w<=0)continue;const o=j*N+i;S[o]+=w*w*max(-2.5,min(2.5,z-A[o]));Q[o]+=w*w;if(w>M[o])M[o]=w}}
  for(let o=0;o<n;o++)if(Q[o])A[o]+=S[o]/Q[o]*M[o]}

/* ---------- висота на процесорі: x — схід, y — північ, як у Geo ---------- */
const far=(x,y)=>{const p=max(0,min(FN-1.001,(x-FX)/FC)),q=max(0,min(FN-1.001,(-y-FX)/FC)),i=floor(p),j=floor(q),f=p-i,g=q-j,o=j*FN+i;return(FAR[o]*(1-f)+FAR[o+1]*f)*(1-g)+(FAR[o+FN]*(1-f)+FAR[o+FN+1]*f)*g};
export function h(x,y){if(!on)return 0;const p=(x-X0)/C,q=(-y-X0)/C;if(p<0||q<0||p>N-1||q>N-1)return far(x,y);const i=min(N-2,floor(p)),j=min(N-2,floor(q)),f=p-i,g=q-j,o=(j*N+i)*4;return(F[o]*(1-f)+F[o+4]*f)*(1-g)+(F[o+N*4]*(1-f)+F[o+N*4+4]*f)*g}
export const range=()=>[lo,hi];
/* рівень підлоги будинку: зазвичай середня висота землі вздовж стін, але з верхнього боку схилу земля не вища за метр над підлогою */
export function base(b){if(!on||!b)return 0;let v=BS.get(b);if(v!==undefined)return v;let s=0,n=0,m=-1e9;const r=b.r[0];for(let i=0;i<r.length;i++){const p=r[i],q=r[(i+1)%r.length],L=hypot(q[0]-p[0],q[1]-p[1]),k=max(1,ceil(L/9));for(let j=0;j<k;j++){const z=h(p[0]+(q[0]-p[0])*j/k,p[1]+(q[1]-p[1])*j/k);s+=z;n++;if(z>m)m=z}}v=max(s/n,m-(b.k=='shed'?.5:1));BS.set(b,v);return v}
/* де промінь (світові x, y, z, напрям) уперше торкнеться землі: метри або 1e9 */
export function ray(ox,oy,oz,dx,dy,dz,lim=9000){if(!on)return dy<-1e-4?oy/-dy:1e9;let t=0,a=0;for(let i=0;i<420&&t<lim;i++){const e=oy+dy*t-h(ox+dx*t,-(oz+dz*t));if(e<=.02){let b=t;for(let k=0;k<14;k++){const m=(a+b)/2;oy+dy*m-h(ox+dx*m,-(oz+dz*m))>0?a=m:b=m}return b}a=t;if(dy>=0&&oy+dy*t>hi+60)return 1e9;t+=max(1.2,min(e*.75,140))}return 1e9}

/* ---------- сітка всієї землі навколо (cx,cy): що далі, то грубша. Нею пишеться глибина, вона ж підкладка далеких місць і пагорби на обрії. Клітинки складено блоками 200 × 200 м, щоб підкладку не малювати там, де вже є докладна земля ---------- */
let ms=null;
export function mesh(cx,cy,small){cx=round(cx/200)*200;cy=round(cy/200)*200;if(ms&&ms.cx==cx&&ms.cy==cy)return ms;const P=[],Q=[],B=new Map(),R=small?[[25,600],[50,2400],[200,6000],[400,14400]]:[[12.5,600],[25,1200],[50,2400],[100,4800],[200,9600],[400,14400]];let r0=0;
  R.forEach(([s,r],k)=>{const n=2*r/s,n1=n+1,o=P.length/3,big=R[k+1]?.[0]/s||1,at=(i,j)=>h(cx-r+i*s,cy-r+j*s),e=max(s,C);
    for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){const x=cx-r+i*s,y=cy-r+j*s;let z;if(abs(x-cx)<r0-1e-3&&abs(y-cy)<r0-1e-3)z=0;else{const H=(i==0||i==n)&&j%big,V=(j==0||j==n)&&i%big;if(H){const a=j-j%big;z=at(i,a)+(at(i,a+big)-at(i,a))*(j%big)/big}else if(V){const a=i-i%big;z=at(a,j)+(at(a+big,j)-at(a,j))*(i%big)/big}else z=h(x,y)}P.push(x,z,-y);const u=(h(x+e,y)-h(x-e,y))/(2*e),v=(h(x,y+e)-h(x,y-e))/(2*e),l=hypot(u,v,1);Q.push(-u/l*127,127/l,v/l*127,0)}
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x=cx-r+(i+.5)*s,y=cy-r+(j+.5)*s;if(abs(x-cx)<r0&&abs(y-cy)<r0)continue;const a=o+j*n1+i,K=floor(x/200)+','+floor(y/200),L=B.get(K)||B.set(K,[]).get(K);L.push(a,a+1,a+n1+1,a,a+n1+1,a+n1)}r0=r});
  const pos=new T.BufferAttribute(new Float32Array(P),3),nor=new T.BufferAttribute(new Int8Array(Q),4,true),all=[];for(const[k,L]of B)B.set(k,new Uint32Array(L));let n=0;for(const L of B.values())n+=L.length;const I=new Uint32Array(n);n=0;for(const L of B.values()){I.set(L,n);n+=L.length}
  return ms={cx,cy,pos,nor,B,I,count:P.length/3}}
