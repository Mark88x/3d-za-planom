// Сторінка «Будинок»: модель із запеченим світлом. Три вигляди: зовні, без даху, усередині
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {DRACOLoader} from 'three/addons/loaders/DRACOLoader.js';
import {L,lang} from './lang.js';
const $=q=>document.querySelector(q),B=new URL('../i/bud3d/',import.meta.url).href,{PI,sin,cos,min,max,abs,hypot,atan2,exp,sqrt}=Math,cl=(x,a,b)=>min(b,max(a,x)),mix=(a,b,t)=>a+(b-a)*t,sm=t=>t*t*(3-2*t);
const st=$('#st'),ui=$('#ui'),tip=$('#tip'),fa=$('#fa'),MOB=matchMedia('(pointer:coarse)').matches||innerWidth<761,CALM=matchMedia('(prefers-reduced-motion:reduce)').matches;
// кімнати: назва, місце камери (план, м), куди дивитись
const RM=[['Вітальня',4.55,8.1,1.35,3.6],['Кухня',1.55,3.55,4.6,.6],['Спальня',10.75,5.75,13.0,7.7],['Дитяча',11.8,3.05,13.2,.4],['Гостьова',9.2,3.1,8.7,.4],['Санвузол',6.3,3.15,6.5,.4],['Хол',7.4,7.6,6.9,3.8],['Тераса',-3.0,7.9,-.6,2.0]];
const fail=t=>{$('#ld').innerHTML=`<p>${t}</p><a href="index.html#zamovyty">${L('Напишіть нам, покажемо самі')}</a>`;if(lang!='uk')$('#ld a').href=lang+'/index.html#zamovyty';$('#ld').classList.remove('off')};
let r;try{r=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'})}catch{fail(L('Цей браузер не показує 3D.'));throw 0}
r.outputColorSpace=T.LinearSRGBColorSpace;r.toneMapping=T.NoToneMapping;const cv=r.domElement;cv.tabIndex=0;cv.setAttribute('aria-label',L('Будинок у 3D. Тягніть, щоб покрутити'));st.insertBefore(cv,fa);
const sc=new T.Scene(),cam=new T.PerspectiveCamera(32,1,.05,160),U={tA:{value:null},tB:{value:null},op:{value:0},ex:{value:1},exo:{value:1},env:{value:null},pap:{value:new T.Color()},ins:{value:0},mx:{value:1}};
const paper=()=>{U.pap.value.setStyle(getComputedStyle(document.documentElement).getPropertyValue('--p').trim()||'#f4f1eb',T.LinearSRGBColorSpace);r.setClearColor(U.pap.value,1);dirty=1};let dirty=1;addEventListener('theme',()=>requestAnimationFrame(paper));
// ---- шейдер: колір × запечене світло, легкий відблиск неба, плівкова крива як на знімках
const TM='\nuniform float ins;\n#define CON mix(1.36,1.18,ins)\n'+T.ShaderChunk.tonemapping_pars_fragment.replace('uniform float toneMappingExposure;','#define toneMappingExposure 1.')+`

vec3 film(vec3 c){c=AgXToneMapping(c);c=pow(clamp(c,0.,1.),vec3(CON/2.2));float l=dot(c,vec3(.2126,.7152,.0722));return clamp(mix(vec3(l),c,1.10),0.,1.);}
vec3 wb(vec3 c,float i){return c*mix(vec3(1.075,.987,.907),vec3(.90,1.,1.20),i);}`;
const EQ=`vec3 envm(vec3 d,float l){vec2 q=vec2(atan(d.z,d.x)*.15915494+.5,acos(clamp(d.y,-1.,1.))*.31830989);vec3 c=textureLod(env,q,l).rgb;return c*c*c*6.;}`;
const VS=`attribute vec2 uv1;varying vec2 vU,vL;varying vec3 vP,vN;varying vec4 vC;
#ifdef VCOL
attribute vec4 color;
#endif
attribute vec4 color_1;varying vec3 vB;
void main(){
vB=color_1.rgb;
vU=uv;vL=uv1;vC=vec4(1.);
#ifdef VCOL
vC=color;
#endif
vP=position;vN=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`;
const FS=`precision highp float;
varying vec3 vB;
varying vec2 vU,vL;varying vec3 vP,vN;varying vec4 vC;uniform sampler2D tA,tB,env,map,amap;uniform float op,ex,exo,mx,sz,rot,rou,met,sat,val,emi;uniform vec3 col,pap;
${TM}${EQ}
vec3 dec(vec3 v){return(exp(v*mx)-1.)/300.;}
void main(){vec3 V=normalize(vP-cameraPosition),N=normalize(vN);if(dot(N,V)>0.)N=-N;vec3 a=col;
#ifdef GLASS
float f=pow(1.-abs(dot(N,V)),4.2)*.86+.085;vec3 e=wb(envm(reflect(V,N),0.),ins)*exo*mix(1.,.35,ins);gl_FragColor=vec4(film(e*f/max(f,.12)),f*.9);return;
#endif
#ifdef MAP
vec2 q=vec2(vU.x,1.-vU.y);
#ifdef WORLD
q=vec2(vP.x,-vP.z);
#endif
if(sz>0.){q/=sz;float s=sin(rot),c=cos(rot);q=vec2(c*q.x-s*q.y,s*q.x+c*q.y);}
#ifdef OWN
q=vU;
#endif
vec4 t=texture2D(map,q);float lu=dot(t.rgb,vec3(.3333));a*=max(mix(vec3(lu),t.rgb,sat),0.)*val;
#ifdef CUT
if(texture2D(amap,q).g<.4)discard;
#endif
#endif
vec3 lm;
if(vL.x<3e-4&&vL.y>.9997)lm=mix(dec(vC.rgb),dec(vB),op);
else{a*=vC.r/.75;lm=mix(dec(texture2D(tA,vL).rgb),dec(texture2D(tB,vL).rgb),op);}
lm=mix(vec3(dot(lm,vec3(.3333))),lm,mix(1.,.72,ins));vec3 c=a*(1.-met)*lm;
float fr=pow(1.-max(dot(N,-V),0.),5.),g=1.-rou;float lum=dot(lm,vec3(.3333));float F=mix(.035*g+fr*g*g*.6,1.,met);vec3 R=reflect(V,N);
vec3 en=envm(R,1.5+rou*6.5);en=mix(vec3(dot(en,vec3(.3,.5,.2))),en,mix(.35,.1,ins));c+=en*F*mix(vec3(1.),a,met)*min(lum*1.1,1.4);
c=wb(c,ins);
#ifdef OUTP
c*=exo;
#else
c*=(vP.x<-.3||vP.x>14.35||vP.z<-.3||vP.z>9.)?exo:ex;
#endif
#ifdef EMI
c=col*1.5;
#endif
#ifdef GRASS
float d=length(vP.xz-vec2(5.4,4.7));vec3 sky=film(wb(envm(V,2.),ins)*exo);vec3 o=film(c);float k=smoothstep(11.5,20.5,d);gl_FragColor=vec4(mix(o,mix(pap,sky,ins),mix(k,smoothstep(17.,20.8,d),ins)),1.);return;
#endif
#ifdef SHEER
gl_FragColor=vec4(film(c),.55);return;
#endif
gl_FragColor=vec4(film(c),1.);}`;
const wt=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1);wt.needsUpdate=true;
const VV=`attribute vec4 color;varying vec3 c;void main(){c=color.rgb;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}`,VF=`precision highp float;varying vec3 c;uniform float exo;${TM}void main(){gl_FragColor=vec4(film(wb(c,ins)*exo),1.);}`;
let G,tri=0,floorM=[],solid=[],roof=[],NAV=null,tex={};
const man=new T.LoadingManager(),bar=$('#ld b');man.onProgress=(u,a,b)=>bar.style.width=max(4,100*a/b)+'%';
const TL=new T.TextureLoader(man),AN=min(8,r.capabilities.getMaxAnisotropy());
const lt=(u,o={})=>new Promise((y,n)=>TL.load(B+u,t=>{Object.assign(t,o);t.needsUpdate=true;y(t)},undefined,n));
async function load(){
  const S=await(await fetch(B+'spec.json')).json(),dr=new DRACOLoader(man).setDecoderPath('https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/libs/draco/gltf/'),gl=new GLTFLoader(man);gl.setDRACOLoader(dr);const k=MOB||r.capabilities.maxTextureSize<8192?'_m':'';
  const lo={flipY:false,generateMipmaps:false,minFilter:T.LinearFilter,colorSpace:T.NoColorSpace},to={wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping,colorSpace:T.SRGBColorSpace,anisotropy:AN};
  const im=[...new Set(Object.values(S.mats).flatMap(m=>[m.f,m.af].filter(Boolean)))],own=new Set(Object.values(S.mats).filter(m=>!m.s).flatMap(m=>[m.f,m.af]));
  const[g,a,b,e,nv]=await Promise.all([gl.loadAsync(B+'budynok.glb'),lt('lm_a'+k+'.webp',lo),lt('lm_b'+k+'.webp',lo),lt('nebo.webp',{wrapS:T.RepeatWrapping,colorSpace:T.NoColorSpace,flipY:false,minFilter:T.LinearMipmapLinearFilter}),fetch(B+'nav.json').then(q=>q.json()),...im.map(async f=>tex[f]=await lt(f,{...to,flipY:!own.has(f)}))]);
  U.tA.value=a;U.tB.value=b;U.env.value=e;U.mx.value=S.mx;U.e1=S.ex;NAV=nv;const M={};
  const mk=n=>{const m=S.mats[n]||{c:[.6,.6,.6],r:.8};const D={VCOL:1},u={...U,map:{value:wt},amap:{value:wt},sz:{value:m.s||0},rot:{value:(m.q||0)*PI/180},rou:{value:m.r??.8},met:{value:(m.m||0)*.8},sat:{value:m.hs?.[0]??1},val:{value:m.hs?.[1]??1},emi:{value:m.e||0},col:{value:new T.Vector3(...(m.f?m.tint||[1,1,1]:m.c))}},o={uniforms:u,vertexShader:VS,fragmentShader:FS,defines:D,side:T.DoubleSide};
    if(m.k=='glass'){D.GLASS=1;o.transparent=true;o.depthWrite=false}if(m.k=='sheer'){D.SHEER=1;o.transparent=true;o.depthWrite=false}
    if(m.f){D.MAP=1;u.map.value=tex[m.f];if(!m.s)D.OWN=1;if(m.af){D.CUT=1;u.amap.value=tex[m.af]}if(n.startsWith('soilg'))D.WORLD=1}
    if(m.e){D.EMI=1;u.col.value.set(1,.80,.56)}if(/^(roofm|fascia|stuc|larch|deck|slab|gravel|mulch|edge|plinth|soilg|sill)/.test(n))D.OUTP=1;if(n.startsWith('soilg'))D.GRASS=1;return new T.ShaderMaterial(o)};
  g.scene.updateMatrixWorld(true);const veg={};
  g.scene.traverse(o=>{if(!o.isMesh)return;let q=o,n='';while(q&&!n){if(/^[mv]_/.test(q.name))n=q.name;q=q.parent}
    if(n[0]=='v'){veg[n.slice(2).replace(/_\d+$/,'')]=o.geometry;return}
    const mn=o.material.name,m=M[mn]??=mk(mn),w=new T.Mesh(o.geometry,m);w.geometry.applyMatrix4(o.matrixWorld);w.name=n;w.matrixAutoUpdate=false;if(m.transparent)w.renderOrder=2;sc.add(w);tri+=o.geometry.index?.count/3||0;const t=n.slice(2);if(/^(roof|lamp)/.test(t))roof.push(w);else if(m.defines.GLASS){}else if(/^floor|^terrace/.test(t))floorM.push(w);else if(/^(house|int|door)/.test(t))solid.push(w)});
  const vm=new T.ShaderMaterial({uniforms:U,vertexShader:VV,fragmentShader:VF,side:T.DoubleSide}),P={};S.place.forEach(p=>(P[p[0]]??=[]).push(p));const q=new T.Matrix4(),v=new T.Vector3(),qt=new T.Quaternion(),s=new T.Vector3(),Y=new T.Vector3(0,1,0);
  for(const n in P){if(!veg[n])continue;const I=new T.InstancedMesh(veg[n],vm,P[n].length);P[n].forEach((p,i)=>I.setMatrixAt(i,q.compose(v.set(p[1],p[3],-p[2]),qt.setFromAxisAngle(Y,n[0]=='d'?p[1]:0),s.set(p[4],p[5],p[4]))));I.frustumCulled=false;I.name='veg_'+n;sc.add(I);tri+=(veg[n].index?.count/3||0)*P[n].length}
  const sk=new T.Mesh(new T.SphereGeometry(90,48,24),new T.ShaderMaterial({uniforms:U,side:T.BackSide,depthWrite:false,vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}',fragmentShader:`precision highp float;varying vec3 d;uniform sampler2D env;uniform float exo;${TM}${EQ}void main(){gl_FragColor=vec4(film(wb(envm(normalize(d),0.),1.)*exo),1.);}`}));sk.renderOrder=-1;sk.frustumCulled=false;sk.visible=false;sc.add(sk);G={sk};
  paper()}
// ---- камера
let mode='out',O={a:-2.27,e:.20,d:22,x:4.6,y:1.25,z:4.6},Og={...O},W={x:4.55,z:8.1,y:1.52,a:0,e:0},vel=[0,0],walk=null,idle=0,touched=false,cut=0;
const HOME={out:{a:-2.27,e:.12,d:27,x:5.0,y:2.0,z:4.7},open:{a:-2.02,e:.92,d:23,x:6.0,y:.2,z:4.55}};
const asp=()=>cv.clientWidth/max(1,cv.clientHeight),fit=()=>max(1,1.42/asp())**1.03;
function place(){if(mode=='in'){cam.position.set(W.x,W.y,W.z);cam.rotation.set(W.e,W.a,0,'YXZ');cam.fov=asp()<1?78:64}else{const d=O.d*fit();cam.position.set(O.x+cos(O.a)*cos(O.e)*d,max(.35,O.y+sin(O.e)*d),O.z-sin(O.a)*cos(O.e)*d);cam.lookAt(O.x,O.y,O.z);cam.fov=32}cam.aspect=asp();cam.updateProjectionMatrix()}
const face=(x,z,tx,tz)=>atan2(-(tx-x),-(tz-z));
const isIn=()=>W.x>-.22;   // на терасі світло як надворі
let RI=0;const RE=[1.15,1.25,1.05,1.6,1.6,1.85,1.3,1];   // око звикає: у темніших кімнатах світліше
function look(dt){const e=U.e1||{o:4,i:13,n:5},[t,x]=mode=='in'?(isIn()?[e.i*RE[RI],e.i*.5*RE[RI]]:[e.o*2.6,e.o*1.25]):mode=='open'?[e.n,e.o]:[e.o*1.7,e.o],k=dt?1-exp(-dt*3.2):1;if(abs(t-U.ex.value)>.002*t||abs(x-U.exo.value)>.002*x)dirty=1;U.ex.value+=(t-U.ex.value)*k;U.exo.value+=(x-U.exo.value)*k}
// ---- навігація сіткою: обхід стін і меблів
const cell=(x,z)=>{const n=NAV,i=((x-n.x)/n.s)|0,j=((z-n.z)/n.s)|0;return i<0||j<0||i>=n.w||j>=n.h?-1:j*n.w+i};let FR;
const free=i=>i>=0&&FR[i];
function near(x,z,R=1.2){const n=NAV;let b=-1,bd=R;const i0=((x-n.x)/n.s)|0,j0=((z-n.z)/n.s)|0,k=Math.ceil(R/n.s);for(let j=j0-k;j<=j0+k;j++)for(let i=i0-k;i<=i0+k;i++){if(i<0||j<0||i>=n.w||j>=n.h||!FR[j*n.w+i])continue;const d=hypot(n.x+(i+.5)*n.s-x,n.z+(j+.5)*n.s-z);if(d<bd){bd=d;b=j*n.w+i}}return b}
const pt=i=>[NAV.x+(i%NAV.w+.5)*NAV.s,NAV.z+((i/NAV.w|0)+.5)*NAV.s];
const clear=(a,b)=>{const n=Math.ceil(hypot(a[0]-b[0],a[1]-b[1])/.05);for(let i=0;i<=n;i++)if(!free(cell(mix(a[0],b[0],i/n),mix(a[1],b[1],i/n))))return false;return true};
function route(x0,z0,x1,z1){const s=near(x0,z0),e=near(x1,z1);if(s<0||e<0)return null;const n=NAV,N=n.w*n.h,g=new Float32Array(N).fill(1e9),p=new Int32Array(N).fill(-1),[ex,ez]=pt(e),h=i=>{const q=pt(i);return hypot(q[0]-ex,q[1]-ez)},Q=[[h(s),s]];g[s]=0;
  const push=v=>{Q.push(v);let i=Q.length-1;while(i){const q=(i-1)>>1;if(Q[q][0]<=Q[i][0])break;[Q[q],Q[i]]=[Q[i],Q[q]];i=q}},pop=()=>{const t=Q[0],l=Q.pop();if(Q.length){Q[0]=l;let i=0;for(;;){let c=2*i+1;if(c>=Q.length)break;if(c+1<Q.length&&Q[c+1][0]<Q[c][0])c++;if(Q[i][0]<=Q[c][0])break;[Q[c],Q[i]]=[Q[i],Q[c]];i=c}}return t};
  while(Q.length){const[f,c]=pop();if(c==e)break;if(f>g[c]+h(c)+1e-4)continue;const x=c%n.w,y=c/n.w|0;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){if(!a&&!b)continue;const X=x+a,Y=y+b;if(X<0||Y<0||X>=n.w||Y>=n.h)continue;const i=Y*n.w+X;if(!FR[i])continue;const w=g[c]+(a&&b?1.4142:1)*n.s*(1+.6*(1-FR[i]/3));if(w<g[i]-1e-6){g[i]=w;p[i]=c;push([w+h(i),i])}}}
  if(p[e]<0&&e!=s)return null;let P=[],c=e;while(c>=0){P.unshift(pt(c));c=p[c]}const O=[P[0]];let i=0;while(i<P.length-1){let j=P.length-1;while(j>i+1&&!clear(P[i],P[j]))j--;O.push(P[j]);i=j}
  // заокруглення кутів
  let q=O;for(let k=0;k<2;k++){const o=[q[0]];for(let i=0;i<q.length-1;i++){const a=q[i],b=q[i+1],l=hypot(a[0]-b[0],a[1]-b[1]),t=min(.25,.35/max(l,.01));if(i)o.push([mix(a[0],b[0],t),mix(a[1],b[1],t)]);if(i<q.length-2)o.push([mix(b[0],a[0],t),mix(b[1],a[1],t)])}o.push(q.at(-1));q=o}return q}
const near2=a=>{while(a>PI)a-=2*PI;while(a<-PI)a+=2*PI;return a};
function go(x,z,yaw){const P=route(W.x,W.z,x,z);if(!P)return false;let l=[0];for(let i=1;i<P.length;i++)l.push(l[i-1]+hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));const D=l.at(-1);if(D<.05&&yaw==null)return true;walk={P,l,D,t:0,T:cl(D/2.1,.45,5.5),yaw,a0:W.a,e0:W.e,turn:D>1.4};vel=[0,0];dirty=1;return true}
const at=(w,s)=>{const{P,l}=w;let i=1;while(i<l.length-1&&l[i]<s)i++;const k=l.length<2?0:cl((s-l[i-1])/max(1e-6,l[i]-l[i-1]),0,1);return l.length<2?P[0]:[mix(P[i-1][0],P[i][0],k),mix(P[i-1][1],P[i][1],k)]};
function step(dt){if(!walk)return;const w=walk;w.t=min(1,w.t+(CALM?1:dt/w.T));const k=sm(w.t),s=k*w.D,p=at(w,s);W.x=p[0];W.z=p[1];
  if(w.turn||w.yaw!=null){let g=W.a;if(w.turn&&s<w.D-.6){const q=at(w,min(w.D,s+1.1));g=face(p[0],p[1],q[0],q[1])}if(w.yaw!=null&&(s>=w.D-1.3||!w.turn))g=w.yaw;else if(!w.turn)g=W.a;W.a+=near2(g-W.a)*(1-exp(-dt*(w.yaw!=null&&s>w.D-1.3?4.5:3.2)));W.e+=(-.03-W.e)*(1-exp(-dt*2))}
  if(w.t>=1&&(w.yaw==null||abs(near2(w.yaw-W.a))<.004))walk=null;dirty=1;mark()}
function mark(){if(mode!='in')return;let b=0,d=1e9;const R=NAV.r;for(let i=0;i<R.length;i++)for(const q of R[i].q)if(W.x>=q[0]&&W.x<=q[2]&&W.z>=q[1]&&W.z<=q[3]){b=R[i].i;d=0}if(d)return;if(b==0&&W.z<4)b=1;RI=b;document.querySelectorAll('#rm button').forEach((e,i)=>{const o=i==b;if((e.getAttribute('aria-pressed')=='true')!=o){e.setAttribute('aria-pressed',o);if(o)e.parentNode.scrollTo({left:e.offsetLeft-e.parentNode.clientWidth/2+e.offsetWidth/2,behavior:CALM?'auto':'smooth'})}})}
// ---- вигляди
let tw=null;const wait=t=>new Promise(y=>setTimeout(y,t));
function say(t,ms=4200){tip.textContent=t;tip.hidden=false;tip.classList.remove('off');clearTimeout(say.t);say.t=setTimeout(()=>tip.classList.add('off'),ms)}
const TIP={out:'Тягніть, щоб покрутити',open:'Тягніть, щоб роздивитись кімнати',in:'Торкніться підлоги, щоб пройти'},seen={};
function flags(){for(const o of roof)o.visible=mode!='open';U.op.value=mode=='open'?1:0;U.ins.value=mode=='in'?1:0;G.sk.visible=mode=='in';document.body.classList.toggle('ins',mode=='in');$('#rm').hidden=mode!='in';cam.near=mode=='in'?.05:.6;cam.far=mode=='in'?180:140}
async function set(m,room){if(m==mode&&!room)return;const same=m==mode,o=mode;touched=true;mode=m;const id=++cut;document.querySelectorAll('#md button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m==m));
  if(m=='in'||o=='in'){fa.classList.add('on');mode=o;await wait(CALM?0:290);if(id!=cut)return;mode=m}
  walk=null;vel=[0,0];flags();
  if(m=='in'){const q=RM[room||0];W.x=q[1];W.z=q[2];W.a=face(q[1],q[2],q[3],q[4]);W.e=-.03;mark()}else{const h=HOME[m];if(o=='in'){O={...h,a:h.a-.25};look(0)}tw={t:0,f:{...O},to:{...h,a:O.a+near2(h.a-O.a)}}}
  look(0);dirty=1;idle=0;if(m=='in'||o=='in'){draw();fa.classList.remove('on')}
  if(!seen[m]){seen[m]=1;say(L(TIP[m]))}else tip.classList.add('off');
  history.replaceState(null,'',location.pathname+location.search+(m=='out'?'':'#'+(m=='in'?'vseredyni':'bez-dahu')))}
document.querySelectorAll('#md button').forEach(b=>b.onclick=()=>set(b.dataset.m));
RM.forEach((q,i)=>{const b=document.createElement('button');b.type='button';b.textContent=L(q[0]);b.setAttribute('aria-pressed',i==0);b.onclick=()=>{if(!go(q[1],q[2],face(q[1],q[2],q[3],q[4])))set('in',i)};$('#rm').append(b)});
// ---- миша, пальці, клавіші
const pts=new Map();let mv=0,pd=0,t0=0,lx=0,ly=0;const ray=new T.Raycaster(),nd=new T.Vector2();
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);if(pts.size==1){mv=0;t0=performance.now();lx=e.clientX;ly=e.clientY;vel=[0,0]}else{mv=99;pd=0}touched=true;if(tw)tw=null;cv.classList.add('dr')});
cv.addEventListener('pointermove',e=>{const p=pts.get(e.pointerId);if(!p){if(mode=='in'&&e.pointerType=='mouse')hov(e);return}const dx=e.clientX-p[0],dy=e.clientY-p[1];p[0]=e.clientX;p[1]=e.clientY;
  if(pts.size==2){const[a,b]=[...pts.values()],d=hypot(a[0]-b[0],a[1]-b[1]);if(pd&&mode!='in')zoom(pd/d);pd=d;if(mode!='in')turn(dx*.5,dy*.5);return}
  mv+=abs(dx)+abs(dy);if(mv>6||mode!='in'){turn(dx,dy);const k=.6;vel=[mix(vel[0],dx,k),mix(vel[1],dy,k)]}});
const up=e=>{const h=pts.delete(e.pointerId);pd=0;if(!pts.size)cv.classList.remove('dr');if(h&&e.type=='pointerup'&&!pts.size){if(mode=='in'&&mv<8&&performance.now()-t0<450){vel=[0,0];tap(e)}if(mv<8)vel=[0,0]}};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
cv.addEventListener('wheel',e=>{e.preventDefault();touched=true;tw=null;if(mode!='in')zoom(exp(cl(e.deltaY*(e.deltaMode?30:1),-120,120)*.0011));else{const d=e.deltaY<0?.5:-.5,x=W.x-sin(W.a)*d,z=W.z-cos(W.a)*d;if(free(cell(x,z))){W.x=x;W.z=z;dirty=1;mark()}}},{passive:false});
function turn(dx,dy){if(mode=='in'){if(walk?.turn)walk.turn=false;if(walk)walk.yaw=null;const k=cam.fov*PI/180/cv.clientHeight*1.15;W.a+=dx*k;W.e=cl(W.e+dy*k,-.95,.85)}else{O.a-=dx*.0052;O.e=cl(O.e+dy*.0048,mode=='open'?.42:.035,1.45)}dirty=1}
function zoom(k){O.d=cl(O.d*k,mode=='open'?9:11,32);dirty=1}
function hit(e){const b=cv.getBoundingClientRect();nd.set((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2);place();cam.updateMatrixWorld();ray.setFromCamera(nd,cam);const d=ray.ray.direction,o=ray.ray.origin;const h=ray.intersectObjects([...floorM,...solid],false)[0];return h&&h.point}
function tap(e){const p=hit(e);if(!p)return;const d=ray.ray.direction,k=p.y>.12?.35:0,l=hypot(d.x,d.z)||1,x=p.x-d.x/l*k,z=p.z-d.z/l*k,n=near(x,z,1.6);if(n<0)return;const q=pt(n);go(q[0],q[1])}
let hv=0;function hov(e){const n=performance.now();if(n-hv<90||walk)return;hv=n;const b=cv.getBoundingClientRect();cv.classList.toggle('wk',(e.clientY-b.top)/b.height>.5)}
const keys=new Set();addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey||e.target.closest?.('button,a,input'))return;if(/^(Arrow|Key[WASD]$)/.test(e.code)){keys.add(e.code);dirty=1;tw=null;touched=true;if(e.code.startsWith('Arrow'))e.preventDefault()}});addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>keys.clear());
function kb(dt){if(!keys.size)return;const K=(a,b)=>(keys.has(a)?1:0)-(keys.has(b)?1:0);if(mode!='in'){turn(K('ArrowLeft','ArrowRight')*260*dt+K('KeyA','KeyD')*260*dt,K('ArrowUp','ArrowDown')*200*dt);const z=K('KeyW','KeyS');if(z)zoom(exp(-z*dt));return}
  walk=null;W.a+=K('ArrowLeft','ArrowRight')*1.7*dt;const f=(K('KeyW','KeyS')||K('ArrowUp','ArrowDown'))*2*dt,s=K('KeyD','KeyA')*2*dt,x=-sin(W.a)*f+cos(W.a)*s,z=-cos(W.a)*f-sin(W.a)*s;if(free(cell(W.x+x,W.z)))W.x+=x;if(free(cell(W.x,W.z+z)))W.z+=z;dirty=1;mark()}
// ---- кадр
let pr=min(devicePixelRatio||1,MOB?1.75:2),slow=0;function size(){const w=st.clientWidth,h=st.clientHeight;r.setPixelRatio(pr);r.setSize(w,h,false);dirty=1}addEventListener('resize',size);
const draw=()=>{place();r.render(sc,cam);dirty=0};let lt0=performance.now();
function frame(t){requestAnimationFrame(frame);const dt=min(.05,(t-lt0)/1000),raw=t-lt0;lt0=t;if(document.hidden)return;kb(dt);step(dt);
  if(tw){tw.t=min(1,tw.t+(CALM?1:dt/1.5));const k=sm(tw.t);for(const q in tw.to)O[q]=mix(tw.f[q],tw.to[q],k);dirty=1;if(tw.t>=1)tw=null}
  if(!pts.size&&(abs(vel[0])+abs(vel[1])>.05)){turn(vel[0]*dt*60,vel[1]*dt*60);const k=exp(-dt*(mode=='in'?13:9));vel=[vel[0]*k,vel[1]*k]}
  if(!touched&&!CALM&&mode=='out'){O.a-=dt*.035;dirty=1}
  if(U.e1)look(dt);if(!dirty)return;draw();
  if(raw>21&&raw<400){if(++slow>14&&pr>.75){pr=max(.75,pr*.82);slow=0;size()}}else slow=max(0,slow-1)}
size();
load().then(()=>{FR=Uint8Array.from(atob(NAV.d),c=>c.charCodeAt(0));O={...HOME.out,a:HOME.out.a+(CALM?0:.10)};const h=location.hash;const q=/vseredyni/.test(h)?'in':/dahu/.test(h)?'open':'';flags();look(0);r.compile(sc,cam);draw();cv.classList.add('on');$('#po').classList.add('off');$('#ld').classList.add('off');ui.hidden=false;requestAnimationFrame(frame);if(q)set(q);else{seen.out=1;say(L(TIP.out))}
  window.__b={W,O:()=>O,U,r,set,go,route,cam,tri,get mode(){return mode},get walk(){return walk},look:(m,o)=>{if(m!=mode){mode=m;flags()}Object.assign(m=='in'?W:O,o);tw=null;touched=true;walk=null;look(0);draw()}};console.log('#готово',Math.round(tri),'трикутників')}).catch(e=>{console.error(e);fail(L('Не вдалося завантажити модель.'))});
